/**
 * Tests for the benchmark LLM client factory + mock client.
 *
 * Real OpenAI / Anthropic / Ollama calls are NOT exercised here — the spec
 * forbids making real API calls in unit tests. The networked clients are
 * covered indirectly by the end-to-end runner dry-run under mock mode.
 */

import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  MockLLMClient,
  createLLMClient,
  OpenAIBenchmarkClient,
  OpenAIResponsesClient,
  REASONING_HEADROOM_TOKENS,
  AnthropicBenchmarkClient,
  OllamaBenchmarkClient,
} from '../llm-providers';

test('MockLLMClient echoes prompt and increments callIndex', async () => {
  const c = new MockLLMClient({ latencyMs: 0 });
  const r1 = await c.complete('first');
  const r2 = await c.complete('second');
  assert.match(r1.text, /\[mock-response-0\]/);
  assert.match(r2.text, /\[mock-response-1\]/);
  assert.equal(r1.model, 'mock');
  assert.equal(r1.provider, 'mock');
  assert.ok(r1.inputTokens > 0);
  assert.ok(r1.outputTokens > 0);
});

test('MockLLMClient uses custom responder', async () => {
  const c = new MockLLMClient({
    latencyMs: 0,
    responder: (p, i) => `call-${i}::${p}`,
  });
  const r = await c.complete('hi');
  assert.equal(r.text, 'call-0::hi');
});

test('createLLMClient(mock) returns MockLLMClient', () => {
  const c = createLLMClient('mock');
  assert.ok(c instanceof MockLLMClient);
  assert.equal(c.getModelName(), 'mock');
  assert.equal(c.getProviderName(), 'mock');
});

test('createLLMClient(gpt-4o-mini) requires an API key', () => {
  const orig = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    assert.throws(
      () => createLLMClient('gpt-4o-mini'),
      /OpenAI API key missing/,
    );
  } finally {
    if (orig !== undefined) process.env.OPENAI_API_KEY = orig;
  }
});

test('createLLMClient(gpt-4o-mini) constructs OpenAIBenchmarkClient with key', () => {
  const c = createLLMClient('gpt-4o-mini', { apiKey: 'sk-test' });
  assert.ok(c instanceof OpenAIBenchmarkClient);
  assert.equal(c.getModelName(), 'gpt-4o-mini');
  assert.equal(c.getProviderName(), 'openai');
});

test('createLLMClient(claude-sonnet-4-6) requires Anthropic key', () => {
  const orig = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  try {
    assert.throws(() => createLLMClient('claude-sonnet-4-6'), /Anthropic API key missing/);
  } finally {
    if (orig !== undefined) process.env.ANTHROPIC_API_KEY = orig;
  }
});

test('createLLMClient(claude-sonnet-4-6) constructs AnthropicBenchmarkClient with key', () => {
  const c = createLLMClient('claude-sonnet-4-6', { apiKey: 'sk-test' });
  assert.ok(c instanceof AnthropicBenchmarkClient);
  assert.equal(c.getProviderName(), 'anthropic');
});

test('createLLMClient(qwen2.5-7b) constructs OllamaBenchmarkClient', () => {
  const c = createLLMClient('qwen2.5-7b');
  assert.ok(c instanceof OllamaBenchmarkClient);
  assert.equal(c.getProviderName(), 'ollama');
  assert.equal(c.getModelName(), 'qwen2.5:7b');
});

test('createLLMClient(unknown) throws', () => {
  // @ts-expect-error — intentional bad input to verify exhaustiveness
  assert.throws(() => createLLMClient('not-a-model'));
});

async function withFetch(
  reply: unknown,
  fn: (sent: { url: string; body: Record<string, unknown> }) => Promise<void>,
): Promise<void> {
  const orig = globalThis.fetch;
  const sent = { url: '', body: {} as Record<string, unknown> };
  globalThis.fetch = (async (url: unknown, init: { body: string }) => {
    sent.url = String(url);
    sent.body = JSON.parse(init.body);
    return new Response(JSON.stringify(reply), { status: 200 });
  }) as unknown as typeof fetch;
  try {
    await fn(sent);
  } finally {
    globalThis.fetch = orig;
  }
}

test('GPT-6 models use the Responses API and leave room for reasoning', async () => {
  const reply = {
    status: 'completed',
    output: [
      { type: 'reasoning' },
      { type: 'message', content: [{ type: 'output_text', text: 'hello' }] },
    ],
    usage: { input_tokens: 7, output_tokens: 50 },
  };
  for (const model of ['gpt-6.2-sol', 'gpt-6.3-astra'] as const) {
    await withFetch(reply, async (sent) => {
      const c = createLLMClient(model, { apiKey: 'sk-test' });
      assert.ok(c instanceof OpenAIResponsesClient);
      const r = await c.complete('q', { systemPrompt: 's', maxTokens: 400, temperature: 0.3 });
      assert.ok(sent.url.endsWith('/responses'));
      assert.equal(sent.body.model, model);
      assert.equal(sent.body.instructions, 's');
      assert.equal(sent.body.max_output_tokens, 400 + REASONING_HEADROOM_TOKENS);
      assert.ok(!('temperature' in sent.body));
      assert.equal(r.text, 'hello');
      assert.equal(r.inputTokens, 7);
      assert.equal(r.outputTokens, 50);
    });
  }
});

test('GPT-6 client throws on a truncated response instead of scoring it', async () => {
  const reply = {
    status: 'incomplete',
    incomplete_details: { reason: 'max_output_tokens' },
    output: [{ type: 'message', content: [{ type: 'output_text', text: 'partial' }] }],
  };
  await withFetch(reply, async () => {
    const c = createLLMClient('gpt-6.2-sol', { apiKey: 'sk-test' });
    await assert.rejects(() => c.complete('q'), /max_output_tokens/);
  });
});

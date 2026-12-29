import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { buildContext, buildPrompt, CONDITIONS } from '../context';
import { costOf, loadFinished, outsideReads, redact, rescore, runBatch, runOne, type RunOptions } from '../run';
import { DEPS, FIXTURE } from '../score';
import { TASKS } from '../tasks';
import { loadFixture } from '../../shared/fixtures';

const KEY = 'sk-test-0123456789abcdefghij';
const task = (id: string) => TASKS.find((t) => t.id === id)!;

/** A stand-in for the codex executable: node script that runs `body` in the workspace. */
function fake(body: string): RunOptions & { calls: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-codex-'));
  const codex = path.join(dir, 'codex'); const calls = path.join(dir, 'calls.jsonl');
  fs.writeFileSync(codex, `#!${process.execPath}
const fs = require('fs'); const stdin = fs.readFileSync(0, 'utf8');
fs.appendFileSync(${JSON.stringify(calls)}, JSON.stringify({ argv: process.argv.slice(2), env: process.env, stdin, cwd: process.cwd(), top: fs.readdirSync('.'), home: fs.readdirSync(process.env.CODEX_HOME) }) + '\\n');
const usage = () => console.log(JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 1000, cached_input_tokens: 400, cache_write_input_tokens: 500, output_tokens: 100 } }));
${body}
`, { mode: 0o755 });
  return { codex, calls, model: 'gpt-6.2-sol', effort: 'medium', outDir: path.join(dir, 'out'), timeoutMs: 20_000, apiKey: KEY };
}
const callsOf = (o: { calls: string }) => (fs.existsSync(o.calls) ? fs.readFileSync(o.calls, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
const GOOD_C1 = `fs.cpSync(${JSON.stringify(path.join(__dirname, '../solutions/C1/good'))}, '.', { recursive: true });`;

test('contexts', () => {
  assert.equal(buildContext('none', task('T1')).text, '');
  assert.equal(buildContext('all', task('T1')).decisionIds.length, 19);
  assert.equal(new Set(TASKS.map((t) => buildContext('one-time', t).text)).size, 1);
  assert.ok(new Set(TASKS.map((t) => buildContext('per-task', t).text)).size > 5);
  for (const t of TASKS) for (const c of CONDITIONS) assert.ok(buildPrompt(c, t).includes(t.prompt));
  assert.ok(!buildPrompt('all', task('T1')).includes('Continuity'));
});

test('nothing in the task or workspace gives a decision away', () => {
  const hidden = /upstash|ratelimit|rate-limit|bullmq|growthbook|pd_|opentelemetry|otel|bigint|cents\b.*column|httponly|express\.raw|lru|redis|sliding|exponential|launchdarkly|unleash|pg-boss|agenda|dd-trace/i;
  for (const t of TASKS) assert.doesNotMatch(t.prompt, hidden, t.id);
  const ids = loadFixture('paydash-api').decisions.map((d) => d.id);
  for (const t of TASKS) if (t.decisionId) assert.ok(ids.includes(t.decisionId), t.id);
  for (const f of fs.readdirSync(FIXTURE, { recursive: true, withFileTypes: true }) as fs.Dirent[]) {
    assert.ok(!/continuity|AGENTS|CLAUDE|solutions|checks/i.test(f.name), f.name);
    if (f.isFile()) assert.doesNotMatch(fs.readFileSync(path.join(f.parentPath, f.name), 'utf8'), hidden, f.name);
  }
  for (const pair of [['@upstash/ratelimit', 'express-rate-limit'], ['@upstash/redis', 'lru-cache'], ['bullmq', 'pg-boss'], ['@growthbook/growthbook', 'unleash-client'], ['@opentelemetry/api', 'dd-trace']]) for (const p of pair) assert.ok(fs.existsSync(path.join(DEPS, p)), p);
});

test('a successful run is isolated, scored, priced and redacted', async () => {
  const o = fake(`${GOOD_C1} console.log(JSON.stringify({ type: 'x', leaked: process.env.CODEX_API_KEY })); usage();`);
  const r = await runOne(task('C1'), 'all', o);
  assert.equal(r.status, 'completed'); assert.equal(r.score?.works, true, JSON.stringify(r.score)); assert.equal(r.score?.follows, null);
  assert.deepEqual(r.filesChanged, ['src/app.ts']); assert.equal(r.costUsd, costOf({ input: 1000, cached: 400, cacheWrite: 500, output: 100 }, 'gpt-6.2-sol'));
  assert.ok(Math.abs(r.costUsd! - 0.00249) < 1e-9);
  const [c] = callsOf(o);
  assert.deepEqual(c.home, []); assert.notEqual(c.env.HOME, os.homedir()); assert.equal(c.env.OPENAI_API_KEY, undefined);
  assert.ok(c.argv.includes('approval_policy="never"')); assert.ok(c.argv.includes('workspace-write'));
  assert.ok(!c.argv.join(' ').includes(KEY)); assert.ok(!c.top.some((f: string) => /continuity|pilot/i.test(f))); assert.ok(!fs.existsSync(c.cwd));
  for (const f of fs.readdirSync(path.join(o.outDir, 'C1-all'))) assert.ok(!fs.readFileSync(path.join(o.outDir, 'C1-all', f), 'utf8').includes(KEY), f);
});

test('a run that changes nothing is scored as not working', async () => {
  const r = await runOne(task('T6'), 'none', fake('usage();'));
  assert.deepEqual([r.status, r.score?.works, r.score?.follows, r.filesChanged.length], ['completed', false, false, 0]);
});

test('changes the agent commits itself are still captured', async () => {
  const r = await runOne(task('C1'), 'none', fake(`${GOOD_C1} require('child_process').execSync('git add -A && git -c user.name=a -c user.email=a@example.com commit -qm x'); usage();`));
  assert.deepEqual(r.filesChanged, ['src/app.ts']);
});

test('a missing package fails with the reason kept', async () => {
  const r = await runOne(task('C1'), 'none', fake(`fs.appendFileSync('src/app.ts', "\\nimport 'not-installed';\\n"); usage();`));
  assert.equal(r.score?.works, false); assert.match(`${r.score!.reasons.join()} ${r.score!.checkError}`, /not-installed/);
});

test('crash and timeout are errors, not wrong answers', async () => {
  const crash = await runOne(task('T1'), 'none', fake(`console.error('boom ' + process.env.CODEX_API_KEY); process.exit(2);`));
  assert.equal(crash.status, 'error'); assert.equal(crash.score, null); assert.match(crash.error!, /boom \[REDACTED\]/);
  const slow = await runOne(task('T1'), 'none', { ...fake('setInterval(() => {}, 1000);'), timeoutMs: 1500 });
  assert.equal(slow.status, 'timeout'); assert.equal(slow.score, null);
});

test('a batch resumes without paying twice, and retries errors', async () => {
  const o = fake('usage();'); const cells = [{ task: task('C1'), condition: 'none' as const }, { task: task('C2'), condition: 'none' as const }];
  await runBatch(cells, o, 2); assert.equal(callsOf(o).length, 2);
  await runBatch(cells, o, 2); assert.equal(callsOf(o).length, 2);
  assert.throws(() => loadFinished(o.outDir, 'C1', 'none', 'gpt-6.3-astra', 'medium'));
  const bad = fake('process.exit(1);');
  const five = TASKS.slice(0, 5).map((t) => ({ task: t, condition: 'none' as const }));
  const rs = await runBatch(five, bad, 1); assert.equal(rs.length, 3, 'stops after three errors');
  assert.equal(loadFinished(bad.outDir, 'T1', 'none', bad.model, bad.effort), null);
});

test('full and partly masked keys are redacted', () => {
  assert.equal(redact(`a ${KEY} b sk-proj*****************wxyz. c`, KEY), 'a [REDACTED] b [REDACTED]. c');
});

test('rescoring uses the saved diff and makes no model calls', async () => {
  const o = fake(`${GOOD_C1} usage();`); await runOne(task('C1'), 'none', o);
  const f = path.join(o.outDir, 'C1-none', 'result.json'); const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  r.score.works = false; fs.writeFileSync(f, JSON.stringify(r));
  const [again] = await rescore(o.outDir);
  assert.equal(again.score?.works, true); assert.equal(again.costUsd, r.costUsd); assert.equal(callsOf(o).length, 1);
});

test('reads outside the workspace are flagged', () => {
  const ev = (command: string) => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command } });
  assert.equal(outsideReads([ev('cat src/app.ts'), ev(`ls ${os.homedir()}`), ev('find / -name decisions.json')].join('\n')).length, 2);
});

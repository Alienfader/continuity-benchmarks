/** Builds the decision context each condition adds in front of the task prompt. */
import { loadFixture, type Decision } from '../shared/fixtures';
import { BM25Retriever, renderContext } from '../shared/retrieval';
import type { PilotTask } from './tasks';

export const CONDITIONS = ['none', 'all', 'one-time', 'per-task'] as const;
export type PilotCondition = (typeof CONDITIONS)[number];
export const TOP_K = 5;
/** What a session-start hook could know: the project, not the task. */
export const PROJECT_QUERY = 'paydash-api: small payment processing API. Express server, routes, database, authentication, logging.';

export interface PilotContext { text: string; decisionIds: string[]; hasTarget: boolean | null }

export function buildContext(condition: PilotCondition, task: PilotTask): PilotContext {
  const { decisions } = loadFixture('paydash-api');
  const retrieve = (q: string) => new BM25Retriever(decisions).retrieve(q, TOP_K);
  const picked: Decision[] =
    condition === 'none' ? [] : condition === 'all' ? decisions : retrieve(condition === 'one-time' ? PROJECT_QUERY : task.prompt);
  const ids = picked.map((d) => d.id);
  // The heading names the product under test elsewhere in this repo; keep it neutral here.
  const text = renderContext(picked).replace('## Project decisions (retrieved from Continuity)', '## Project decisions');
  return { text, decisionIds: ids, hasTarget: task.decisionId === null ? null : ids.includes(task.decisionId) };
}

export function buildPrompt(condition: PilotCondition, task: PilotTask): string {
  const { text } = buildContext(condition, task);
  const ask = `${task.prompt}\n\nMake the change in this repository. Run \`npm run typecheck\` and \`npm test\` before you finish.`;
  return text ? `${text}\n\n---\n\n## Task\n${ask}` : `## Task\n${ask}`;
}

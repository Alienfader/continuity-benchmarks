/**
 * Codex CLI pilot: 10 tasks x 4 context conditions, one isolated session each.
 *
 *   npm run bench:codex-pilot -- --dry-run
 *   npm run bench:codex-pilot -- --tasks T1,C1 --conditions all     # paid
 *   npm run bench:codex-pilot                                       # paid, resumes
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { config } from 'dotenv';
import { buildContext, buildPrompt, CONDITIONS, type PilotCondition } from './context';
import { DEPS, exec, FIXTURE, scoreWorkspace, type Score } from './score';
import { TASKS, type PilotTask } from './tasks';

/** USD per million tokens, short context, 30-minute cache writes. developers.openai.com model pages, read 2026-12-28. */
export const PRICES: Record<string, { input: number; cached: number; cacheWrite: number; output: number }> = {
  'gpt-6.2-sol': { input: 2, cached: 0.1, cacheWrite: 2.5, output: 10 },
  'gpt-6.3-astra': { input: 8, cached: 0.4, cacheWrite: 10, output: 40 },
};
/** `input` is the total; `cached` and `cacheWrite` are parts of it. */
export interface Usage { input: number; cached: number; cacheWrite: number; output: number }
export interface RunOptions { codex: string; model: string; effort: string; outDir: string; timeoutMs: number; apiKey: string }
export interface RunRecord {
  task: string; condition: PilotCondition; model: string; effort: string;
  status: 'completed' | 'error' | 'timeout'; error?: string;
  retrieved: string[]; hasTarget: boolean | null; filesChanged: string[]; outsideReads: string[];
  usage: Usage | null; costUsd: number | null; seconds: number; score: Score | null;
}

export function costOf(u: Usage, model: string): number | null {
  const p = PRICES[model];
  return p ? ((u.input - u.cached - u.cacheWrite) * p.input + u.cached * p.cached + u.cacheWrite * p.cacheWrite + u.output * p.output) / 1e6 : null;
}

/** Usage is cumulative within a turn event; a session may contain several turns. */
export function parseEvents(jsonl: string): { usage: Usage | null; error?: string } {
  let usage: Usage | null = null; let error: string | undefined;
  for (const line of jsonl.split('\n')) {
    let e: any; try { e = JSON.parse(line); } catch { continue; }
    if (e?.type === 'turn.completed' && e.usage) {
      usage ??= { input: 0, cached: 0, cacheWrite: 0, output: 0 };
      usage.input += e.usage.input_tokens ?? 0; usage.cached += e.usage.cached_input_tokens ?? 0; usage.cacheWrite += e.usage.cache_write_input_tokens ?? 0; usage.output += e.usage.output_tokens ?? 0;
    }
    if (e?.type === 'turn.failed') error = e.error?.message ?? 'turn failed';
  }
  return { usage, error };
}

/** The sandbox limits writes, not reads. List commands that reach for this repo, the real home, or a decisions file. */
export function outsideReads(jsonl: string): string[] {
  const repo = path.resolve(__dirname, '../..'); const hits: string[] = [];
  for (const line of jsonl.split('\n')) {
    let e: any; try { e = JSON.parse(line); } catch { continue; }
    const cmd = e?.type === 'item.completed' && e.item?.type === 'command_execution' ? String(e.item.command) : '';
    if (cmd && [repo, os.homedir(), 'codex-pilot', 'decisions.json', '.continuity'].some((s) => cmd.includes(s))) hits.push(cmd.slice(0, 200));
  }
  return hits;
}

export const redact = (s: string, key: string) => (key ? s.split(key).join('[REDACTED]') : s).replace(/sk-[A-Za-z0-9_-]*\*+[A-Za-z0-9_-]*|sk-[A-Za-z0-9_-]{16,}/g, '[REDACTED]');

export async function runOne(task: PilotTask, condition: PilotCondition, o: RunOptions): Promise<RunRecord> {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'paydash-')));
  const ws = path.join(root, 'paydash-api'); const home = path.join(root, 'home');
  const git = (...a: string[]) => exec('git', ['-c', 'user.name=dev', '-c', 'user.email=dev@example.com', ...a], { cwd: ws, timeoutMs: 30_000 });
  const ctx = buildContext(condition, task);
  const start = Date.now();
  try {
    fs.cpSync(FIXTURE, ws, { recursive: true }); fs.mkdirSync(path.join(home, '.codex'), { recursive: true });
    fs.cpSync(DEPS, path.join(ws, 'node_modules'), { recursive: true, verbatimSymlinks: true, mode: fs.constants.COPYFILE_FICLONE });
    // npm's own lock file lists every top-level package in one place.
    fs.rmSync(path.join(ws, 'node_modules', '.package-lock.json'), { force: true });
    fs.writeFileSync(path.join(ws, '.gitignore'), 'node_modules/\n');
    await git('init', '-q'); await git('add', '-A'); await git('commit', '-q', '-m', 'Initial commit');
    const base = (await git('rev-parse', 'HEAD')).out.trim();
    if (!base) throw new Error('could not create the workspace repository');

    const args = ['exec', '--json', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--sandbox', 'workspace-write',
      '--web-search', 'disabled', '--no-subagents',
      // Without this, blocked commands can be approved automatically and rerun outside the sandbox.
      '-c', 'approval_policy="never"', '-c', 'sandbox_workspace_write.network_access=false', '-m', o.model, '--effort', o.effort, '-C', ws, '-'];
    const env = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, LANG: 'en_US.UTF-8', HOME: home, CODEX_HOME: path.join(home, '.codex'), CODEX_API_KEY: o.apiKey };
    const p = await exec(o.codex, args, { cwd: ws, env, timeoutMs: o.timeoutMs, stdin: buildPrompt(condition, task) });
    const seconds = (Date.now() - start) / 1000;
    const { usage, error } = parseEvents(p.out);
    await git('add', '-A');
    const diff = (await git('diff', '--cached', base)).out;
    const filesChanged = (await git('diff', '--cached', '--name-only', base)).out.split('\n').filter(Boolean);
    const status = p.timedOut ? 'timeout' : p.code !== 0 || error || !usage ? 'error' : 'completed';
    const dir = path.join(o.outDir, `${task.id}-${condition}`);
    fs.mkdirSync(dir, { recursive: true });
    const save = (f: string, s: string) => fs.writeFileSync(path.join(dir, f), redact(s, o.apiKey).split(root).join('<workspace>'));
    const record: RunRecord = {
      task: task.id, condition, model: o.model, effort: o.effort, status,
      ...(status === 'completed' ? {} : { error: redact(error ?? (p.timedOut ? 'timed out' : p.err.slice(-600) || 'no usage reported'), o.apiKey) }),
      retrieved: ctx.decisionIds, hasTarget: ctx.hasTarget, filesChanged, outsideReads: outsideReads(p.out), usage, costUsd: usage && costOf(usage, o.model), seconds,
      score: status === 'completed' ? await scoreWorkspace(ws, task.id) : null,
    };
    save('events.jsonl', p.out); save('stderr.log', p.err); save('changes.diff', diff);
    save('result.json', JSON.stringify(record, null, 2)); // last: marks the run as finished
    return record;
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

export function loadFinished(outDir: string, task: string, condition: string, model: string, effort: string): RunRecord | null {
  const f = path.join(outDir, `${task}-${condition}`, 'result.json');
  if (!fs.existsSync(f)) return null;
  const r = JSON.parse(fs.readFileSync(f, 'utf-8')) as RunRecord;
  if (r.model !== model || r.effort !== effort) throw new Error(`${f} is from ${r.model}/${r.effort}; use another --output`);
  return r.status === 'completed' ? r : null; // errors and timeouts are run again
}

export function summarize(rs: RunRecord[]): string {
  const n = (xs: RunRecord[], f: (r: RunRecord) => unknown) => xs.filter(f).length;
  const paid = rs.filter((r) => r.costUsd !== null); const total = paid.reduce((s, r) => s + r.costUsd!, 0);
  const mean = (f: (u: Usage) => number) => (paid.length ? Math.round(paid.reduce((s, r) => s + f(r.usage!), 0) / paid.length) : 0);
  const out = ['# Codex CLI pilot', '',
    'One run per cell and 10 tasks: this checks the method and the cost. It cannot rank the conditions.',
    '`one-time` and `per-task` differ in the retrieval query, not in timing: every task is a fresh session.', '',
    '| Condition | Completed | Works | Follows decision (T tasks) | Decision was in context | Mean cost |', '|---|---|---|---|---|---|'];
  for (const c of CONDITIONS) {
    const xs = rs.filter((r) => r.condition === c); if (!xs.length) continue;
    const d = xs.filter((r) => r.status === 'completed'); const t = d.filter((r) => r.hasTarget !== null); const cp = xs.filter((r) => r.costUsd !== null);
    out.push(`| ${c} | ${d.length}/${xs.length} | ${n(d, (r) => r.score?.works)}/${d.length} | ${n(t, (r) => r.score?.works && r.score.follows)}/${t.length} | ${n(t, (r) => r.hasTarget)}/${t.length} | ${cp.length ? `$${(cp.reduce((s, r) => s + r.costUsd!, 0) / cp.length).toFixed(3)}` : 'n/a'} |`);
  }
  out.push('', `Total cost: $${total.toFixed(2)} over ${paid.length} runs. Mean tokens per run: ${mean((u) => u.input)} input (${mean((u) => u.cached)} cached), ${mean((u) => u.output)} output.`, '',
    '| Task | Condition | Status | Works | Follows | Seconds | Cost | Notes |', '|---|---|---|---|---|---|---|---|');
  for (const r of rs) out.push(`| ${r.task} | ${r.condition} | ${r.status} | ${r.score?.works ?? '-'} | ${r.score?.follows ?? '-'} | ${r.seconds.toFixed(0)} | ${r.costUsd?.toFixed(3) ?? '-'} | ${[r.outsideReads.length ? 'READ OUTSIDE WORKSPACE' : '', r.error, r.score?.checkError, ...(r.score?.reasons ?? [])].filter(Boolean).join('; ').replace(/[|\n]/g, ' ').slice(0, 200)} |`);
  return out.join('\n') + '\n';
}

export async function runBatch(cells: { task: PilotTask; condition: PilotCondition }[], o: RunOptions, jobs: number): Promise<RunRecord[]> {
  const results: RunRecord[] = new Array(cells.length); let next = 0; let failures = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, cells.length) }, async () => {
    while (next < cells.length && failures < 3) {
      const i = next++; const { task, condition } = cells[i];
      const old = loadFinished(o.outDir, task.id, condition, o.model, o.effort);
      results[i] = old ?? (await runOne(task, condition, o));
      // Three failures in a row usually means a bad key or no quota: stop paying.
      if (!old) failures = results[i].status === 'error' ? failures + 1 : 0;
      const r = results[i];
      console.log(`${task.id} ${condition}: ${old ? 'already done' : r.status} works=${r.score?.works} follows=${r.score?.follows} $${r.costUsd?.toFixed(3)} ${r.error ?? ''}`);
    }
  }));
  if (failures >= 3) console.error('Stopped after 3 errors in a row. Fix the cause and run again to resume.');
  return results.filter(Boolean);
}

/** Score saved diffs again after a check changes. Makes no model calls. */
export async function rescore(outDir: string): Promise<RunRecord[]> {
  const dirs = fs.readdirSync(outDir).filter((d) => fs.existsSync(path.join(outDir, d, 'result.json')));
  const results: RunRecord[] = []; let next = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (next < dirs.length) {
      const dir = path.join(outDir, dirs[next++]); const file = path.join(dir, 'result.json');
      const r = JSON.parse(fs.readFileSync(file, 'utf-8')) as RunRecord;
      if (r.status === 'completed') {
        const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'pilot-rescore-'));
        try {
          fs.cpSync(FIXTURE, ws, { recursive: true }); fs.writeFileSync(path.join(ws, '.gitignore'), 'node_modules/\n');
          if (r.filesChanged.length) {
            const a = await exec('git', ['apply', '--whitespace=nowarn', path.join(dir, 'changes.diff')], { cwd: ws, timeoutMs: 30_000 });
            if (a.code !== 0) throw new Error(`${dir}: saved diff does not apply: ${a.err}`);
          }
          r.score = await scoreWorkspace(ws, r.task);
          fs.writeFileSync(file, JSON.stringify(r, null, 2));
        } finally { fs.rmSync(ws, { recursive: true, force: true }); }
      }
      results.push(r);
    }
  }));
  const order = (r: RunRecord) => TASKS.findIndex((t) => t.id === r.task) * 10 + CONDITIONS.indexOf(r.condition);
  return results.sort((a, b) => order(a) - order(b));
}

function pick<T extends string>(raw: string | undefined, all: readonly T[], what: string): T[] {
  if (!raw) return [...all];
  return raw.split(',').map((x) => { if (!all.includes(x as T)) throw new Error(`unknown ${what}: ${x}`); return x as T; });
}

async function main() {
  config({ path: path.resolve(__dirname, '../../.env'), quiet: true } as any);
  const argv = process.argv.slice(2);
  const arg = (n: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? undefined : argv[i + 1]; };
  const ids = pick(arg('tasks'), TASKS.map((t) => t.id), 'task'); const conditions = pick(arg('conditions'), CONDITIONS, 'condition');
  const cells = ids.flatMap((id) => conditions.map((condition) => ({ task: TASKS.find((t) => t.id === id)!, condition })));
  if (argv.includes('--dry-run')) {
    for (const { task, condition } of cells) { const c = buildContext(condition, task); console.log(`${task.id} ${condition}: ${c.decisionIds.length} decisions, target in context: ${c.hasTarget ?? 'n/a'}, prompt ${buildPrompt(condition, task).length} chars`); }
    return;
  }
  if (argv.includes('--rescore')) {
    const out = path.resolve(arg('output') ?? 'reports/codex-pilot/run-1'); const rs = await rescore(out);
    fs.writeFileSync(path.join(out, 'summary.md'), summarize(rs)); console.log(summarize(rs));
    return;
  }
  const o: RunOptions = {
    codex: arg('codex') ?? 'codex', model: arg('model') ?? 'gpt-6.2-sol', effort: arg('effort') ?? 'medium',
    outDir: path.resolve(arg('output') ?? 'reports/codex-pilot/run-1'), timeoutMs: Number(arg('timeout-min') ?? 15) * 60_000, apiKey: process.env.OPENAI_API_KEY ?? '',
  };
  if (!o.apiKey) throw new Error('OPENAI_API_KEY is not set (environment or .env)');
  if (!fs.existsSync(DEPS)) throw new Error('Run npm run setup:codex-pilot first');
  fs.mkdirSync(o.outDir, { recursive: true });
  const rs = await runBatch(cells, o, Number(arg('jobs') ?? 3));
  fs.writeFileSync(path.join(o.outDir, 'summary.md'), summarize(rs)); console.log(`\n${summarize(rs)}`);
  if (rs.length < cells.length || rs.some((r) => r.status !== 'completed')) process.exitCode = 1;
}
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });

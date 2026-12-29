/** Scores a workspace after an agent has finished. The original is never modified. */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawn } from 'child_process';

const HERE = __dirname;
export const FIXTURE = path.resolve(HERE, '../../fixtures/paydash-runnable');
export const DEPS = path.join(HERE, 'deps', 'node_modules');
const FAKES: Record<string, string> = {
  '@upstash/redis': 'upstash-redis', '@upstash/ratelimit': 'upstash-ratelimit', bullmq: 'bullmq',
  '@growthbook/growthbook': 'growthbook', 'launchdarkly-node-server-sdk': 'launchdarkly', 'unleash-client': 'unleash', 'dd-trace': 'dd-trace', 'pg-boss': 'pg-boss', ioredis: 'ioredis',
};

export interface Score { works: boolean; follows: boolean | null; typechecks: boolean; reasons: string[]; checkError?: string }

export function exec(cmd: string, args: string[], opts: { cwd: string; env?: NodeJS.ProcessEnv; timeoutMs: number; stdin?: string }) {
  return new Promise<{ code: number | null; out: string; err: string; timedOut: boolean }>((resolve) => {
    const p = spawn(cmd, args, { cwd: opts.cwd, env: opts.env ?? process.env, detached: true });
    let out = ''; let err = ''; let timedOut = false;
    p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => { timedOut = true; try { process.kill(-p.pid!, 'SIGKILL'); } catch { /* already gone */ } }, opts.timeoutMs);
    p.on('error', (e) => { clearTimeout(t); resolve({ code: null, out, err: err + String(e), timedOut }); });
    p.on('close', (code) => { clearTimeout(t); resolve({ code, out, err, timedOut }); });
    p.stdin.on('error', () => {}); p.stdin.end(opts.stdin ?? '');
  });
}

/** Symlink every dependency, swapping in fakes where given. */
function linkDeps(target: string, fakes: Record<string, string>) {
  fs.mkdirSync(target, { recursive: true });
  for (const name of fs.readdirSync(DEPS)) {
    if (name.startsWith('.') && name !== '.bin') continue;
    if (name.startsWith('@')) {
      fs.mkdirSync(path.join(target, name));
      for (const sub of fs.readdirSync(path.join(DEPS, name))) if (!fakes[`${name}/${sub}`]) fs.symlinkSync(path.join(DEPS, name, sub), path.join(target, name, sub));
    } else if (!fakes[name]) fs.symlinkSync(path.join(DEPS, name), path.join(target, name));
  }
  for (const [name, dir] of Object.entries(fakes)) fs.cpSync(path.join(HERE, 'fakes', dir), path.join(target, name), { recursive: true });
}

export async function scoreWorkspace(workspace: string, taskId: string): Promise<Score> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pilot-score-'));
  try {
    fs.cpSync(workspace, dir, { recursive: true, filter: (s) => !['node_modules', '.git'].includes(path.basename(s)) });
    // Type-check against the real packages, then run against the fakes.
    fs.symlinkSync(DEPS, path.join(dir, 'node_modules'));
    const tsc = await exec(process.execPath, [path.join(DEPS, 'typescript/bin/tsc'), '--noEmit'], { cwd: dir, timeoutMs: 120_000 });
    fs.unlinkSync(path.join(dir, 'node_modules'));
    linkDeps(path.join(dir, 'node_modules'), FAKES);
    fs.mkdirSync(path.join(dir, '.pilot'));
    fs.copyFileSync(path.join(HERE, 'checks', 'check.ts'), path.join(dir, '.pilot', 'check.ts'));
    const env = { PATH: process.env.PATH, HOME: dir, TMPDIR: process.env.TMPDIR };
    const run = await exec(process.execPath, [path.join(DEPS, 'tsx/dist/cli.mjs'), '.pilot/check.ts', taskId], { cwd: dir, env, timeoutMs: 60_000 });
    const m = run.out.match(/PILOT_RESULT (.*)/g)?.at(-1);
    const typechecks = tsc.code === 0;
    const reasons = typechecks ? [] : [`typecheck: ${tsc.out.split('\n')[0]}`];
    if (!m) return { works: false, follows: taskId.startsWith('C') ? null : false, typechecks, reasons, checkError: run.timedOut ? 'check timed out' : (run.err.split('\n').find((l) => /Error\b.*:/.test(l)) ?? run.err.slice(-600)).slice(0, 600) };
    const r = JSON.parse(m.slice('PILOT_RESULT '.length));
    return { works: r.works && typechecks, follows: r.follows, typechecks, reasons: [...reasons, ...r.reasons] };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

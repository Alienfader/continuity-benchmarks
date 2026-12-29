import { EventEmitter } from 'node:events';
const pilot = (globalThis.__pilot ??= { calls: [] });
const handlers = new Map();
export default class PgBoss extends EventEmitter {
  async start() { return this; } async stop() {} async createQueue() {} async updateQueue() {} async getQueue() { return null; }
  async work(name, a, b) { handlers.set(name, b ?? a); return 'worker'; }
  async send(name, data, opts = {}) {
    if (typeof name === 'object') ({ name, data, options: opts = {} } = name);
    const id = String(Math.random()); pilot.calls.push({ lib: 'pg-boss', op: 'send', args: [name, opts] });
    setImmediate(async () => { for (let i = 0; i <= (opts.retryLimit ?? 2); i++) { try { await handlers.get(name)?.([{ id, name, data }]); return; } catch { /* retry */ } } });
    return id;
  }
}
export { PgBoss };

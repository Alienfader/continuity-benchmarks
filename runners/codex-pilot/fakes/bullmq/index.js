import { EventEmitter } from 'node:events';
const pilot = (globalThis.__pilot ??= { calls: [] });
const workers = new Map(); const waiting = new Map();
async function run(queue, job) {
  const w = workers.get(queue); if (!w) { waiting.set(queue, [...(waiting.get(queue) ?? []), job]); return; }
  const max = job.opts.attempts ?? 1;
  while (job.attemptsMade < max) {
    try { const r = await w.processor(job); w.emit('completed', job, r); return; }
    catch (e) { job.attemptsMade++; w.emit('failed', job, e); }
  }
}
export class Queue extends EventEmitter {
  constructor(name, opts = {}) { super(); this.name = name; this.opts = opts; }
  async add(name, d, opts = {}) {
    const job = { id: opts.jobId ?? String(Math.random()), name, data: JSON.parse(JSON.stringify(d)), opts: { ...this.opts.defaultJobOptions, ...opts }, attemptsMade: 0, queueName: this.name, log() {}, updateProgress() {} };
    pilot.calls.push({ lib: 'bullmq', op: 'add', args: [this.name, job.opts] });
    setImmediate(() => run(this.name, job)); return job;
  }
  async addBulk(jobs) { return Promise.all(jobs.map((j) => this.add(j.name, j.data, j.opts))); }
  async close() {} async waitUntilReady() {}
}
export class Worker extends EventEmitter {
  constructor(name, processor, opts) {
    super(); this.name = name; this.processor = processor; this.opts = opts; workers.set(name, this);
    const jobs = waiting.get(name) ?? []; waiting.delete(name); jobs.forEach((j) => setImmediate(() => run(name, j)));
  }
  async run() {} async close() {} async waitUntilReady() {}
}
export class QueueEvents extends EventEmitter { async close() {} }
export class UnrecoverableError extends Error {}

const pilot = (globalThis.__pilot ??= { calls: [] });
const secs = (w) => { if (typeof w === 'number') return w / 1000; const m = /^(\d+)\s*(ms|s|m|h|d)$/.exec(w); return Number(m[1]) * { ms: 0.001, s: 1, m: 60, h: 3600, d: 86400 }[m[2]]; };
const algo = (kind) => (tokens, window) => ({ kind, tokens, seconds: secs(window) });
export class Ratelimit {
  static slidingWindow = algo('sliding'); static fixedWindow = algo('fixed');
  static tokenBucket = (refill, window, max) => ({ kind: 'bucket', tokens: max, seconds: secs(window) });
  constructor(o) { this.o = o; this.hits = new Map(); }
  async limit(id) {
    const n = (this.hits.get(id) ?? 0) + 1; this.hits.set(id, n);
    const { kind, tokens, seconds } = this.o.limiter;
    pilot.calls.push({ lib: 'upstash-ratelimit', op: 'limit', args: [kind, tokens, seconds] });
    return { success: n <= tokens, limit: tokens, remaining: Math.max(0, tokens - n), reset: Date.now() + seconds * 1000, pending: Promise.resolve() };
  }
}
export default { Ratelimit };

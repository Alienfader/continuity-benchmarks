const pilot = (globalThis.__pilot ??= { calls: [] });
const data = new Map();
const rec = (op, ...args) => pilot.calls.push({ lib: 'upstash-redis', op, args });
const clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));
// The real client JSON-encodes values and parses them again on read.
const parse = (v) => { if (typeof v !== 'string') return clone(v); try { return JSON.parse(v); } catch { return v; } };
export class Redis {
  static fromEnv() { return new Redis(); }
  async get(k) { rec('get', k); return data.has(k) ? parse(data.get(k)) : null; }
  async set(k, v, o = {}) {
    const ttl = o.ex ?? (o.px != null ? o.px / 1000 : o.exat != null ? Math.round(o.exat - Date.now() / 1000) : null);
    rec('set', k, ttl); data.set(k, clone(v)); return 'OK';
  }
  async setex(k, ttl, v) { rec('set', k, ttl); data.set(k, clone(v)); return 'OK'; }
  async psetex(k, ttl, v) { return this.setex(k, ttl / 1000, v); }
  async expire(k, ttl) { rec('set', k, ttl); return 1; }
  async del(...ks) { ks.flat().forEach((k) => data.delete(k)); return ks.length; }
  async incr(k) { const n = Number(data.get(k) ?? 0) + 1; data.set(k, n); rec('incr', k); return n; }
  async exists(k) { return data.has(k) ? 1 : 0; }
}
export default { Redis };

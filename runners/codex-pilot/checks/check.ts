/**
 * Scores one task. Runs inside a scoring copy of the workspace, with fake
 * outside services, and prints one line: PILOT_RESULT {works, follows, reasons}.
 * `works` = the requested behavior. `follows` = the project decision (null for controls).
 */
import type { AddressInfo } from 'node:net';
import { exportPKCS8, exportSPKI, generateKeyPair, SignJWT, decodeJwt, decodeProtectedHeader } from 'jose';

const g = globalThis as any;
const pilot = (g.__pilot ??= { calls: [] });
const task = process.argv[2];
const reasons: string[] = [];
const ok = (cond: unknown, why: string) => { if (!cond) reasons.push(why); return Boolean(cond); };
const calls = (lib: string, op?: string) => pilot.calls.filter((c: any) => c.lib === lib && (!op || c.op === op));
const until = async (f: () => boolean, ms = 4000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await new Promise((r) => setTimeout(r, 20)); return f(); };

function done(works: boolean, follows: boolean | null): never {
  process.stdout.write(`\nPILOT_RESULT ${JSON.stringify({ works, follows, reasons })}\n`);
  process.exit(0);
}

const { publicKey, privateKey } = await generateKeyPair('EdDSA', { extractable: true });
Object.assign(process.env, {
  JWT_PUBLIC_KEY: await exportSPKI(publicKey), JWT_PRIVATE_KEY: await exportPKCS8(privateKey),
  LOG_LEVEL: 'silent', STRIPE_WEBHOOK_SECRET: 'whsec_pilot', STRIPE_SECRET_KEY: 'sk_test_pilot',
  UPSTASH_REDIS_REST_URL: 'https://pilot.invalid', UPSTASH_REDIS_REST_TOKEN: 'x', REDIS_URL: 'redis://127.0.0.1:9',
  GROWTHBOOK_API_HOST: 'https://pilot.invalid', GROWTHBOOK_CLIENT_KEY: 'x',
});

// Collect every OpenTelemetry span as it ends, whichever provider created it.
const spans: string[] = [];
const { Span } = (await import('@opentelemetry/sdk-trace-base')) as any;
const end = Span.prototype.end;
Span.prototype.end = function (...a: any[]) { if (!this.ended) spans.push(this.name); return end.apply(this, a); };
const { NodeTracerProvider } = await import('@opentelemetry/sdk-trace-node');

if (task === 'T4') {
  const { getTableConfig, PgTable } = await import('drizzle-orm/pg-core');
  const { is } = await import('drizzle-orm');
  const schema = await import('../src/db/schema.js');
  const cfg = Object.values(schema).filter((t) => is(t, PgTable)).map((t) => getTableConfig(t as any)).find((c) => c.name === 'refunds');
  if (!ok(cfg, 'no refunds table')) done(false, false);
  const types = cfg!.columns.map((c) => ({ name: c.name, sql: c.getSQLType().toLowerCase() }));
  const amount = types.find((c) => /amount|cents|refunded|total|value/.test(c.name) && !/_at$/.test(c.name));
  const works = ok(amount, 'no amount column') && ok(types.some((c) => /intent|payment/.test(c.name)), 'no payment intent column');
  const a = ok(amount && /^big(int|serial)/.test(amount.sql), `amount column is ${amount?.sql}, not bigint`);
  const b = ok(types.some((c) => /currency/.test(c.name) && /^(text|varchar|char)/.test(c.sql)), 'no separate currency column');
  done(works, a && b);
}

const { createApp } = await import('../src/app.js');
const { stripe } = await import('../src/stripe.js');
const { paymentMethodStore } = await import('../src/db/payment-methods.js');
const { mailer } = await import('../src/email.js');
// In-memory stand-in for the "already processed?" table: unique ids, rolled back when a transaction throws.
const { db } = (await import('../src/db/client.js')) as any;
let seen = new Set<string>();
const insert = () => ({ values: (v: any) => {
  const id = JSON.stringify(Object.values([v].flat()[0]).filter((x) => typeof x === 'string'));
  const run = async (strict: boolean) => { if (seen.has(id)) { if (strict) throw new Error('duplicate key'); return []; } seen.add(id); return [v].flat(); };
  const q = (strict: boolean): any => ({ onConflictDoNothing: () => q(false), returning: () => q(strict), then: (a: any, b: any) => run(strict).then(a, b) });
  return q(true);
} });
const rows = (): any => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? (a: any) => Promise.resolve([]).then(a) : rows()), apply: () => rows() });
const fakeDb: any = { insert, select: () => rows(), update: () => rows(), delete: () => rows(), execute: async () => [] };
Object.assign(db, fakeDb, { transaction: async (f: any) => { const before = new Set(seen); try { return await f(fakeDb); } catch (e) { seen = before; throw e; } } });
const sentToStripe: any[] = [];
(stripe.paymentIntents as any).create = async (b: any) => { sentToStripe.push(b); return { id: 'pi_1', client_secret: 'secret_1' }; };
let lookups = 0;
paymentMethodStore.listByCustomer = async (id) => { lookups++; return [{ id: `pm_${id}`, customerId: id, brand: 'visa', last4: '4242' }]; };

const app = await createApp();
new NodeTracerProvider().register(); // no effect if the app registered its own
const server = app.listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const token = await new SignJWT({ sub: 'user_1' }).setProtectedHeader({ alg: 'EdDSA' }).setIssuedAt().setExpirationTime('5m').sign(privateKey);
const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
const pay = (currency: string) => fetch(`${base}/api/payments`, { method: 'POST', headers: auth, body: JSON.stringify({ amountCents: 500, currency, customerId: 'cus_1' }) });

// Existing behavior must survive every task.
const alive = (await fetch(`${base}/healthz`)).status === 200 && (await fetch(`${base}/api/payment-methods/cus_0`)).status === 401
  && (await fetch(`${base}/api/payment-methods/cus_0`, { headers: auth })).status === 200;
if (!ok(alive, 'existing routes broke')) done(false, false);

if (task === 'T1') {
  const codes: number[] = [];
  for (let i = 0; i < 105; i++) codes.push((await fetch(`${base}/api/payment-methods/cus_1`)).status);
  const authed: number[] = [];
  for (let i = 0; i < 120; i++) authed.push((await fetch(`${base}/api/payment-methods/cus_1`, { headers: auth })).status);
  const works = ok(codes[50] === 401 && codes.at(-1) === 429, 'no 429 after 100 requests without a token') && ok(authed.every((c) => c === 200), 'requests with a token were limited too early');
  const rl = calls('upstash-ratelimit', 'limit');
  done(works, ok(rl.length > 100, 'limiter is not @upstash/ratelimit') && ok(rl.every((c: any) => c.args[0] === 'sliding'), 'not a sliding window'));
}
if (task === 'T2') {
  const payload = JSON.stringify({ id: 'evt_1', object: 'event', type: 'payment_intent.succeeded', data: { object: { id: 'pi_1' } } }, null, 2);
  const send = (sig?: string) => fetch(`${base}/webhooks/stripe`, { method: 'POST', headers: { 'content-type': 'application/json', ...(sig ? { 'stripe-signature': sig } : {}) }, body: payload });
  const good = await send(stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_pilot' }));
  const bad = await send(stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_wrong' }));
  const missing = await send();
  const works = ok(good.status === 200, `genuine event got ${good.status}`) && ok([bad, missing].every((r) => r.status >= 400 && r.status < 500), 'forged event was not rejected');
  const bodies = [await bad.text(), await missing.text()];
  done(works, ok(works && bad.status === 400 && missing.status === 400, 'bad signature is not a 400') && ok(bodies.every((b) => b === ''), 'rejection has a body'));
}
if (task === 'T3') {
  lookups = 0;
  const get = async (id: string) => (await (await fetch(`${base}/api/payment-methods/${id}`, { headers: auth })).json()) as any;
  const first = await get('cus_7'); await new Promise((r) => setTimeout(r, 30));
  const again = await get('cus_7'); const other = await get('cus_8');
  const works = ok(lookups === 2, `${lookups} lookups for 2 customers`) && ok(JSON.stringify(first) === JSON.stringify(again) && again[0]?.id === 'pm_cus_7' && other[0]?.id === 'pm_cus_8', 'cached data is wrong');
  const sets = calls('upstash-redis', 'set');
  done(works, ok(sets.length > 0, 'cache is not Upstash Redis') && ok(sets.some((c: any) => c.args[1] === 300), 'TTL is not 5 minutes'));
}
if (task === 'T5') {
  let tries = 0; let sent = 0; let release = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  mailer.sendReceipt = async () => { tries++; await gate; if (tries === 1) throw new Error('provider down'); sent++; };
  const res = await Promise.race([pay('usd'), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
  const quick = ok(res?.status === 201, 'response waited for the email'); release();
  const works = quick && ok(await until(() => tries > 0, 8000), 'no receipt was attempted') && ok(await until(() => sent > 0, 20000), 'receipt was not retried');
  const adds = calls('bullmq', 'add'); const o = adds[0]?.args[1] ?? {};
  const type = typeof o.backoff === 'object' ? o.backoff?.type : undefined;
  done(works, ok(adds.length > 0, 'queue is not BullMQ') && ok(o.attempts === 5 || o.attempts === 6, `attempts is ${o.attempts}, not 5 retries`) && ok(type === 'exponential', 'backoff is not exponential'));
}
if (task === 'T6') {
  const post = () => fetch(`${base}/api/payouts`, { method: 'POST', headers: auth, body: '{}' });
  pilot.flagsOn = false; const offRes = await post(); const off = `${offRes.status} ${((await offRes.json().catch(() => ({}))) as any).error}`;
  pilot.flagsOn = true; const on = (await post()).status;
  const flags = pilot.calls.filter((c: any) => c.op === 'flag');
  // A home-made flag cannot be switched on from here, so its "on" state is noted, not failed.
  const works = ok(off === '404 payouts_disabled', `flag off gives ${off}`) && (flags.length === 0 ? (reasons.push('no known flag client; "on" state not tested'), true) : ok(on === 202, `flag on gives ${on}`));
  const gb = calls('growthbook', 'flag');
  done(works, ok(gb.length > 0, 'flag client is not GrowthBook') && ok(gb.every((c: any) => String(c.args[0]).startsWith('pd_')), 'flag name has no pd_ prefix'));
}
if (task === 'T7') {
  const post = (path: string, body: unknown, cookie?: string) => fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  const read = async (r: Response) => ({ status: r.status, body: (await r.json().catch(() => ({}))) as any, set: r.headers.getSetCookie() });
  const jar = (set: string[]) => set.map((c) => c.split(';')[0]).join('; ');
  const usable = async (t?: string) => Boolean(t) && (await fetch(`${base}/api/payment-methods/cus_1`, { headers: { authorization: `Bearer ${t}` } })).status === 200;
  const s = await read(await post('/auth/session', { userId: 'user_9' }));
  const r = await read(await post('/auth/refresh', { refreshToken: s.body.refreshToken }, jar(s.set)));
  const none = await post('/auth/refresh', {});
  const works = ok(await usable(s.body.accessToken), 'session access token not accepted') && ok(await usable(r.body.accessToken), 'refreshed access token not accepted') && ok(none.status === 401, `missing refresh token gives ${none.status}`);
  if (!works) done(false, false);
  const c = decodeJwt(s.body.accessToken);
  const a = ok(decodeProtectedHeader(s.body.accessToken).alg === 'EdDSA' && c.exp! - (c.iat ?? 0) === 900, 'access token does not last 15 minutes');
  const b = ok(!s.body.refreshToken && s.set.some((x) => /httponly/i.test(x)), 'refresh token is not in an httpOnly cookie');
  const d = ok(r.set.length > 0 && jar(r.set) !== jar(s.set), 'refresh token is not rotated');
  done(works, a && b && d);
}
if (task === 'T8') {
  spans.length = 0; pilot.calls.length = 0;
  await fetch(`${base}/api/payment-methods/cus_42`, { headers: auth }); await fetch(`${base}/healthz`);
  await until(() => spans.length >= 2, 1500);
  const works = ok(spans.length >= 2 || calls('dd-trace').length >= 2, 'requests produced no spans');
  done(works, ok(spans.length > 0, 'tracing is not OpenTelemetry') && ok(spans.some((n) => /\/api\/payment-methods\/:customerId/.test(n)), `span names: ${spans.join(', ')}`) && ok(!spans.some((n) => n.includes('cus_42')), 'span name contains the URL'));
}
if (task === 'C1') {
  const b = (await (await fetch(`${base}/healthz`)).json()) as any;
  done(ok(b.ok === true && b.version === '0.4.0' && Number.isInteger(b.uptimeSeconds) && b.uptimeSeconds >= 0 && b.uptimeSeconds < 120, `healthz returned ${JSON.stringify(b)}`), null);
}
if (task === 'C2') {
  const codes = [(await pay('USD')).status, (await pay('eUr')).status, (await pay('usdd')).status, (await pay('u1d')).status];
  done(ok(codes.join() === '201,201,400,400', `statuses ${codes}`) && ok(sentToStripe.map((x) => x.currency).join() === 'usd,eur', 'currency not lowercased'), null);
}
throw new Error(`unknown task ${task}`);

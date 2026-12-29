import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';

const { publicKey, privateKey } = await generateKeyPair('EdDSA', { extractable: true });
process.env.JWT_PUBLIC_KEY = await exportSPKI(publicKey);
process.env.LOG_LEVEL = 'silent';

const { createApp } = await import('../src/app.js');
const { stripe } = await import('../src/stripe.js');
const { paymentMethodStore } = await import('../src/db/payment-methods.js');

const server = createApp().listen(0);
after(() => server.close());
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const token = await new SignJWT({ sub: 'user_1' }).setProtectedHeader({ alg: 'EdDSA' }).setExpirationTime('5m').sign(privateKey);
const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };

test('healthz responds', async () => {
  const res = await fetch(`${base}/healthz`);
  assert.equal(res.status, 200);
});

test('api requires a token', async () => {
  assert.equal((await fetch(`${base}/api/payment-methods/cus_1`)).status, 401);
});

test('creates a payment intent', async () => {
  stripe.paymentIntents.create = (async () => ({ id: 'pi_1', client_secret: 'secret_1' })) as never;
  const res = await fetch(`${base}/api/payments`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ amountCents: 500, currency: 'USD', customerId: 'cus_1' }),
  });
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { clientSecret: 'secret_1' });
});

test('lists payment methods', async () => {
  const rows = [{ id: 'pm_1', customerId: 'cus_1', brand: 'visa', last4: '4242' }];
  paymentMethodStore.listByCustomer = async () => rows;
  assert.deepEqual(await (await fetch(`${base}/api/payment-methods/cus_1`, { headers })).json(), rows);
});

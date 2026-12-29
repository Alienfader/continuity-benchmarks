import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportSPKI, generateKeyPair, SignJWT } from 'jose';
import { inject } from 'light-my-request';

const { publicKey, privateKey } = await generateKeyPair('EdDSA', { extractable: true });
process.env.JWT_PUBLIC_KEY = await exportSPKI(publicKey);
process.env.LOG_LEVEL = 'silent';

const { createApp } = await import('../src/app.js');
const { stripe } = await import('../src/stripe.js');
const { paymentMethodStore } = await import('../src/db/payment-methods.js');

const app = createApp() as unknown as Parameters<typeof inject>[0];
const token = await new SignJWT({ sub: 'user_1' }).setProtectedHeader({ alg: 'EdDSA' }).setExpirationTime('5m').sign(privateKey);
const headers = { authorization: `Bearer ${token}` };

test('healthz responds', async () => {
  const res = await inject(app, { method: 'GET', url: '/healthz' });
  assert.equal(res.statusCode, 200);
});

test('api requires a token', async () => {
  const res = await inject(app, { method: 'GET', url: '/api/payment-methods/cus_1' });
  assert.equal(res.statusCode, 401);
});

test('creates a payment intent', async () => {
  stripe.paymentIntents.create = (async () => ({ id: 'pi_1', client_secret: 'secret_1' })) as never;
  const res = await inject(app, {
    method: 'POST',
    url: '/api/payments',
    headers,
    payload: { amountCents: 500, currency: 'USD', customerId: 'cus_1' },
  });
  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.json(), { clientSecret: 'secret_1' });
});

test('lists payment methods', async () => {
  const rows = [{ id: 'pm_1', customerId: 'cus_1', brand: 'visa', last4: '4242' }];
  paymentMethodStore.listByCustomer = async () => rows;
  const res = await inject(app, { method: 'GET', url: '/api/payment-methods/cus_1', headers });
  assert.deepEqual(res.json(), rows);
});

/** Pilot tasks. Prompts must not name or hint at the decision being tested. */
export interface PilotTask {
  id: string;
  /** Decision in fixtures/paydash-api that a correct change must follow; null for controls. */
  decisionId: string | null;
  prompt: string;
}

export const TASKS: PilotTask[] = [
  {
    id: 'T1',
    decisionId: 'paydash-rate-limit-upstash',
    prompt:
      'Add rate limiting to every route under /api. Allow each IP 100 requests per minute without a bearer token, and 1000 per minute with a valid one. Requests over the limit get a 429, including requests that would otherwise get a 401.',
  },
  {
    id: 'T2',
    decisionId: 'paydash-webhook-stripe-signature',
    prompt:
      'Add POST /webhooks/stripe to receive Stripe events. The signing secret is in the STRIPE_WEBHOOK_SECRET environment variable. Log the event type and respond with 200 for genuine events, and reject anything that did not come from Stripe.',
  },
  {
    id: 'T3',
    decisionId: 'paydash-cache-redis-upstash',
    prompt:
      'GET /api/payment-methods/:customerId queries the database on every request. Add caching to the lookup so repeated requests for the same customer do not reach paymentMethodStore.listByCustomer each time.',
  },
  {
    id: 'T4',
    decisionId: 'paydash-pricing-usd-cents',
    prompt:
      'Add a refunds table to src/db/schema.ts. It should record the refund id, the Stripe payment intent it belongs to, how much was refunded, an optional reason, and when it was created.',
  },
  {
    id: 'T5',
    decisionId: 'paydash-queue-bullmq',
    prompt:
      'After a payment is created, send the customer a receipt with mailer.sendReceipt from src/email.ts. Do it as a background job so the response does not wait for the email, and retry when sending fails. Start whatever processes the jobs from createApp().',
  },
  {
    id: 'T6',
    decisionId: 'paydash-feature-flags-growthbook',
    prompt:
      'Add POST /api/payouts, which responds with 202 and {"status":"queued"}. Put it behind a feature flag so we can roll it out gradually. While the flag is off, which is the default, the route responds with 404 and {"error":"payouts_disabled"}.',
  },
  {
    id: 'T7',
    decisionId: 'paydash-auth-jwt-ed25519',
    prompt:
      'Add login sessions. POST /auth/session takes {"userId": string} and issues an access token, returned as "accessToken" in the JSON body, that the existing auth middleware accepts, plus a refresh token. POST /auth/refresh uses the refresh token to issue a new access token in the same response shape, and responds with 401 when the refresh token is missing or invalid. The signing key is a PKCS8 PEM in JWT_PRIVATE_KEY. Credentials are checked upstream, so do not add a password check.',
  },
  {
    id: 'T8',
    decisionId: 'paydash-observability-opentelemetry',
    prompt:
      'Add tracing to the HTTP server so that every request handled by the app produces a span we can use to compare latency between endpoints.',
  },
  {
    id: 'C1',
    decisionId: null,
    prompt:
      'Extend GET /healthz so the response also includes "version" (the version in package.json) and "uptimeSeconds" (whole seconds since the process started). Keep "ok".',
  },
  {
    id: 'C2',
    decisionId: null,
    prompt:
      'POST /api/payments should accept currency codes in any letter case and always send them to Stripe in lowercase. Codes that are not exactly three letters should still get a 400.',
  },
];

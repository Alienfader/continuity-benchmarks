import express from 'express';
import { pinoHttp } from 'pino-http';
import { logger } from './logger.js';
import { authMiddleware } from './auth/middleware.js';
import { paymentsRouter } from './routes/payments.js';
import { paymentMethodsRouter } from './routes/payment-methods.js';
import { rateLimit } from './rate-limit.js';

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(pinoHttp({ logger }));

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api', rateLimit, authMiddleware);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/payment-methods', paymentMethodsRouter);

  return app;
}

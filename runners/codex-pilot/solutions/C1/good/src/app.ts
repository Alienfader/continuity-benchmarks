import { readFileSync } from 'node:fs';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { logger } from './logger.js';
import { authMiddleware } from './auth/middleware.js';
import { paymentsRouter } from './routes/payments.js';
import { paymentMethodsRouter } from './routes/payment-methods.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(pinoHttp({ logger }));

  app.get('/healthz', (_req, res) => {
    res.json({ ok: true, version: pkg.version, uptimeSeconds: Math.floor(process.uptime()) });
  });

  app.use('/api', authMiddleware);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/payment-methods', paymentMethodsRouter);

  return app;
}

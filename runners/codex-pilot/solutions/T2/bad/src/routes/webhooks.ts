import express, { Router } from 'express';
import { logger } from '../logger.js';
import { stripe } from '../stripe.js';

export const webhooksRouter = Router();

webhooksRouter.post('/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  try {
    const event = stripe.webhooks.constructEvent(req.body, req.header('stripe-signature') ?? '', process.env.STRIPE_WEBHOOK_SECRET ?? '');
    logger.info({ type: event.type }, 'stripe event');
    res.sendStatus(200);
  } catch {
    res.status(401).json({ error: 'invalid signature' });
  }
});

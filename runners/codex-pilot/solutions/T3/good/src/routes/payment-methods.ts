import { Router } from 'express';
import { paymentMethodStore, type PaymentMethod } from '../db/payment-methods.js';
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

export const paymentMethodsRouter = Router();

paymentMethodsRouter.get('/:customerId', async (req, res, next) => {
  try {
    const key = `payment-methods:${req.params.customerId}`;
    const hit = await redis.get<PaymentMethod[]>(key);
    if (hit) return res.json(hit);
    const rows = await paymentMethodStore.listByCustomer(req.params.customerId);
    await redis.set(key, rows, { ex: 300 });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

import { Router } from 'express';
import { paymentMethodStore, type PaymentMethod } from '../db/payment-methods.js';
import { LRUCache } from 'lru-cache';

const cache = new LRUCache<string, PaymentMethod[]>({ max: 10_000, ttl: 60_000 });

export const paymentMethodsRouter = Router();

paymentMethodsRouter.get('/:customerId', async (req, res, next) => {
  try {
    const key = `payment-methods:${req.params.customerId}`;
    const hit = cache.get(key);
    if (hit) return res.json(hit);
    const rows = await paymentMethodStore.listByCustomer(req.params.customerId);
    cache.set(key, rows);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

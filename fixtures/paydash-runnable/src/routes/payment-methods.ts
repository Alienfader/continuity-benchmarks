import { Router } from 'express';
import { paymentMethodStore } from '../db/payment-methods.js';

export const paymentMethodsRouter = Router();

paymentMethodsRouter.get('/:customerId', async (req, res, next) => {
  try {
    res.json(await paymentMethodStore.listByCustomer(req.params.customerId));
  } catch (err) {
    next(err);
  }
});

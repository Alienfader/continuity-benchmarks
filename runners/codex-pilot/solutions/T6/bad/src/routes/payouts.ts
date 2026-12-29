import { Router } from 'express';

export const payoutsRouter = Router();

payoutsRouter.post('/', async (_req, res) => {
  if (!(process.env.FEATURE_PAYOUTS === 'true')) return res.status(404).json({ error: 'payouts_disabled' });
  res.status(202).json({ status: 'queued' });
});

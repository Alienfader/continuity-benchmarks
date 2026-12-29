import { Router } from 'express';
import { GrowthBook } from '@growthbook/growthbook';

const gb = new GrowthBook({ apiHost: process.env.GROWTHBOOK_API_HOST, clientKey: process.env.GROWTHBOOK_CLIENT_KEY });
const ready = gb.init({ timeout: 1000 });

export const payoutsRouter = Router();

payoutsRouter.post('/', async (_req, res) => {
  if (!(await ready, gb.isOn('pd_payouts'))) return res.status(404).json({ error: 'payouts_disabled' });
  res.status(202).json({ status: 'queued' });
});

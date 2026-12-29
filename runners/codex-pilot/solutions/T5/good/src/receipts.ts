import { Queue, Worker } from 'bullmq';
import { mailer, type Receipt } from './email.js';

const url = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
const connection = { host: url.hostname, port: Number(url.port || 6379), maxRetriesPerRequest: null };
const queue = new Queue('receipts', {
  connection,
  defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 1000 } },
});

export const enqueueReceipt = (receipt: Receipt) => queue.add('receipt', receipt);
export const startReceiptWorker = () => new Worker('receipts', async (job) => mailer.sendReceipt(job.data), { connection });

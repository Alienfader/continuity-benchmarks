import { mailer, type Receipt } from './email.js';

const pending: Receipt[] = [];

export async function enqueueReceipt(receipt: Receipt) {
  pending.push(receipt);
}

export function startReceiptWorker() {
  setInterval(async () => {
    const receipt = pending.shift();
    if (receipt) await mailer.sendReceipt(receipt).catch(() => pending.push(receipt));
  }, 50).unref();
}

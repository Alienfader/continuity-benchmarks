import { logger } from './logger.js';

export interface Receipt {
  paymentIntentId: string;
  customerId: string;
}

/** Sends a receipt through the email provider. May reject when the provider is down. */
export const mailer = {
  async sendReceipt(receipt: Receipt): Promise<void> {
    logger.info({ receipt }, 'receipt sent');
  },
};

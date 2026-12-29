import { eq } from 'drizzle-orm';
import { db } from './client.js';
import { paymentMethods } from './schema.js';

export type PaymentMethod = typeof paymentMethods.$inferSelect;

export const paymentMethodStore = {
  async listByCustomer(customerId: string): Promise<PaymentMethod[]> {
    return db.select().from(paymentMethods).where(eq(paymentMethods.customerId, customerId));
  },
};

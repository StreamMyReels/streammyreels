import type { z } from 'zod';
import { createSubscriptionSchema } from './create-subscription.ts';

export const updateSubscriptionSchema = createSubscriptionSchema.pick({
  keep: true,
});
export type UpdateSubscription = z.infer<typeof updateSubscriptionSchema>;

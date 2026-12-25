import type { z } from 'zod';
import { subscriptionSchema } from './subscription.ts';

export const updateSubscriptionSchema = subscriptionSchema
  .pick({ keep: true, followed: true, paused: true })
  .partial();
export type UpdateSubscription = z.infer<typeof updateSubscriptionSchema>;

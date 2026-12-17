import { z } from 'zod';
import { createSubscriptionSchema } from './create-subscription.ts';

export const subscriptionSchema = createSubscriptionSchema.extend({
  id: z.uuid().describe('Identifies the subscription in other requests.'),
  videos: z.int().describe('Videos that should be in the library.'),
  downloaded: z.int().describe('How many of them are.'),
  unwatched: z.int().describe('Downloaded videos that were never played.'),
  error: z
    .string()
    .nullable()
    .describe('Why the last check failed, if it did.'),
  checkedAt: z.iso
    .datetime()
    .nullable()
    .describe('Time of the last check, in UTC. null while one is due.'),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

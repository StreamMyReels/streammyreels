import { z } from 'zod';
import { createSubscriptionSchema } from './create-subscription.ts';

export const subscriptionSchema = createSubscriptionSchema
  .omit({ chosen: true, ignored: true })
  .extend({
    id: z.uuid().describe('Identifies the subscription in other requests.'),
    followed: z
      .boolean()
      .describe('Whether new videos and new versions are downloaded.'),
    paused: z.boolean().describe('Whether its waiting downloads stay waiting.'),
    videos: z
      .int()
      .describe('Its videos, without old versions and ignored ones.'),
    downloaded: z.int().describe('How many of them are downloaded.'),
    ignored: z.int().describe('Videos that are only listed.'),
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

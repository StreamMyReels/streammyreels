import { z } from 'zod';
import { sourceKinds } from './source-kind.ts';
import { webLink } from './web-link.ts';

export const createSubscriptionSchema = z.object({
  url: webLink.describe('Link to the channel or playlist.'),
  kind: z.enum(sourceKinds).describe('What the link leads to.'),
  title: z.string().trim().min(1).max(500).describe('Name to show.'),
  keep: z
    .int()
    .min(1)
    .max(1000)
    .nullable()
    .describe(
      'Keep only this many videos, from the top of the channel or playlist. Older ones are removed unless they are in a list. null keeps all.',
    ),
});
export type CreateSubscription = z.infer<typeof createSubscriptionSchema>;

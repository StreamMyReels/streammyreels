import { z } from 'zod';
import { qualities } from './quality.ts';
import { views } from './view.ts';

/** What a user can set in the app. */
export const settingsSchema = z.object({
  activeDownloads: z
    .int()
    .min(1)
    .max(20)
    .describe('Downloads running at the same time, from 1 to 20.'),
  quality: z
    .enum(qualities)
    .describe(
      'How good new downloads are: the best there is, at most this many lines, or only the sound.',
    ),
  view: z
    .enum(views)
    .describe('How the app shows the videos of a channel or playlist.'),
  checkEveryMinutes: z
    .int()
    .min(5)
    .max(10080)
    .describe(
      'Minutes between looking for new videos in what you follow, from 5 to 10080, which is a week.',
    ),
});
export type Settings = z.infer<typeof settingsSchema>;

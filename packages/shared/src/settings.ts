import { z } from 'zod';

/** What a user can set in the app. */
export const settingsSchema = z.object({
  checkEveryMinutes: z
    .int()
    .min(5)
    .max(10080)
    .describe(
      'Minutes between looking for new videos in what you follow, from 5 to 10080, which is a week.',
    ),
});
export type Settings = z.infer<typeof settingsSchema>;

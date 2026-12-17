import { z } from 'zod';
import { webLink } from './web-link.ts';

export const createDownloadsSchema = z.object({
  videos: z
    .object({ url: webLink, title: z.string().max(1000).nullable() })
    .array()
    .min(1)
    .max(5000)
    .describe(
      'Links and titles. Videos that are in the library already are skipped.',
    ),
});
export type CreateDownloads = z.infer<typeof createDownloadsSchema>;

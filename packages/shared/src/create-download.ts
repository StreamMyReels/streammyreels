import { z } from 'zod';
import { webLink } from './web-link.ts';

// The documentation shows the descriptions below on its API page.
export const createDownloadSchema = z.object({
  url: webLink.describe(
    'Link to the video. Must start with http:// or https://.',
  ),
});
export type CreateDownload = z.infer<typeof createDownloadSchema>;

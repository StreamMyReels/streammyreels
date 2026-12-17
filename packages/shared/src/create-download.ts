import { z } from 'zod';

// The documentation shows the descriptions below on its API page.
export const createDownloadSchema = z.object({
  // http(s) only: the URL reaches yt-dlp's command line, where a leading "-"
  // would be read as an option.
  url: z
    .url({ protocol: /^https?$/ })
    .describe('Link to the video. Must start with http:// or https://.'),
});
export type CreateDownload = z.infer<typeof createDownloadSchema>;

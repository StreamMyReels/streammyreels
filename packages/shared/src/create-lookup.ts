import { z } from 'zod';
import { webLink } from './web-link.ts';

export const createLookupSchema = z.object({
  url: webLink.describe('Link to a video, playlist or channel.'),
  wholeList: z
    .boolean()
    .default(false)
    .describe(
      'For a link to a video inside a playlist: read the playlist, not only the video.',
    ),
});
export type CreateLookup = z.input<typeof createLookupSchema>;

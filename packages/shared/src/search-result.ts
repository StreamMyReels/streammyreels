import { z } from 'zod';
import { transcriptLineSchema } from './transcript-line.ts';

export const searchResultSchema = z.object({
  downloadId: z.uuid().describe('The video in which it is said.'),
  lines: z
    .array(transcriptLineSchema)
    .describe('The first places in the video, at most 5.'),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

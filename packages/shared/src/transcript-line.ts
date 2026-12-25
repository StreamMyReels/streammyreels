import { z } from 'zod';

export const transcriptLineSchema = z.object({
  start: z.number().min(0).describe('When it is said, in seconds.'),
  text: z.string().describe('What is said.'),
});
export type TranscriptLine = z.infer<typeof transcriptLineSchema>;

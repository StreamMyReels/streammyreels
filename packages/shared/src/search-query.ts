import { z } from 'zod';

export const searchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .describe(
      'The words to look for, in this order. Ignores case and accents.',
    ),
});

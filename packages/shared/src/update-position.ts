import { z } from 'zod';

export const updatePositionSchema = z.object({
  seconds: z
    .int()
    .min(0)
    .max(1_000_000)
    .describe('Where to go on, from the start. 0 to begin again.'),
});

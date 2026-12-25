import { z } from 'zod';

export const createListSchema = z.object({
  name: z.string().trim().min(1).max(100).describe('Name of the list.'),
});
export type CreateList = z.infer<typeof createListSchema>;

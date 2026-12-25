import { z } from 'zod';
import { createListSchema } from './create-list.ts';

export const updateListSchema = z.object({
  name: createListSchema.shape.name.optional(),
  downloadIds: z
    .uuid()
    .array()
    .max(5000)
    .refine((ids) => new Set(ids).size === ids.length, 'Duplicate videos')
    .optional()
    .describe(
      'All videos of the list in their new order. Others leave the list.',
    ),
});
export type UpdateList = z.infer<typeof updateListSchema>;

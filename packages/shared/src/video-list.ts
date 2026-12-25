import { z } from 'zod';

export const videoListSchema = z.object({
  id: z.uuid().describe('Identifies the list in other requests.'),
  name: z.string().describe('Name of the list.'),
  downloadIds: z
    .uuid()
    .array()
    .describe('Downloads in the list, in their order.'),
});
export type VideoList = z.infer<typeof videoListSchema>;

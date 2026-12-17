import { z } from 'zod';
import { sourceKinds } from './source-kind.ts';
import { webLink } from './web-link.ts';

export const lookupSchema = z.object({
  url: z.string().describe('The link to use in other requests.'),
  kind: z.enum(['video', ...sourceKinds]).describe('What the link leads to.'),
  title: z.string().describe('Name of the video, channel or playlist.'),
  videos: z
    .object({
      url: webLink,
      title: z.string().nullable(),
      duration: z.number().nullable(),
    })
    .array()
    .describe('The videos behind the link, in the order of the site.'),
});
export type Lookup = z.infer<typeof lookupSchema>;

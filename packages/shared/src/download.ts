import { z } from 'zod';
import { downloadStatuses } from './download-status.ts';

// The documentation shows the descriptions below on its API page.
export const downloadSchema = z.object({
  id: z.uuid().describe('Identifies the download in other requests.'),
  url: z.string().describe('The link as it was sent.'),
  title: z
    .string()
    .nullable()
    .describe('Title of the video, known once it is downloaded.'),
  status: z.enum(downloadStatuses).describe('How far the download is.'),
  error: z.string().nullable().describe('Why it failed, if it did.'),
  createdAt: z.iso.datetime().describe('When the link was added, in UTC.'),
});
export type Download = z.infer<typeof downloadSchema>;

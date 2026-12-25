import { z } from 'zod';
import { downloadStatuses } from './download-status.ts';

// The documentation shows the descriptions below on its API page.
export const downloadSchema = z.object({
  id: z.uuid().describe('Identifies the download in other requests.'),
  url: z.string().describe('The link as it was sent.'),
  title: z
    .string()
    .nullable()
    .describe('Title of the video, known once its download starts.'),
  status: z
    .enum(downloadStatuses)
    .describe(
      'How far the download is. An ignored video is only listed, until you choose to download it.',
    ),
  progress: z.int().describe('Downloaded part in percent, from 0 to 100.'),
  totalBytes: z
    .number()
    .nullable()
    .describe('Size of the download in bytes, if known.'),
  secondsLeft: z
    .int()
    .nullable()
    .describe('Estimated time left while downloading, if known.'),
  channel: z.string().nullable().describe('Who published the video.'),
  duration: z.int().nullable().describe('Length of the video in seconds.'),
  subscriptionId: z
    .uuid()
    .nullable()
    .describe(
      'The channel or playlist it belongs to. null for a single video.',
    ),
  watchedAt: z.iso
    .datetime()
    .nullable()
    .describe('When it was last played, in UTC.'),
  position: z
    .int()
    .describe('Where playing goes on, in seconds. 0 for the start.'),
  version: z
    .int()
    .nullable()
    .describe('Number of an old version, from 1. Null for the latest version.'),
  goneAt: z.iso
    .datetime()
    .nullable()
    .describe('When the source was found to have deleted the video, in UTC.'),
  error: z.string().nullable().describe('Why it failed, if it did.'),
  createdAt: z.iso.datetime().describe('When the link was added, in UTC.'),
});
export type Download = z.infer<typeof downloadSchema>;

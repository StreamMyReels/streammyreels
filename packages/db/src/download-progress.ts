import type { DownloadRow } from './download-row.ts';

/** What is known while a video downloads. */
export type DownloadProgress = Partial<
  Pick<
    DownloadRow,
    'title' | 'channel' | 'duration' | 'progress' | 'totalBytes' | 'secondsLeft'
  >
>;

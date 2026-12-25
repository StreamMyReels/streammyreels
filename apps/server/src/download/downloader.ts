import type { DownloadProgress } from '@streammyreels/db';
import type { Quality } from '@streammyreels/shared';
import type { Downloaded } from './downloaded.ts';

export interface Downloader {
  /** Downloads a video into an empty folder. */
  download(
    url: string,
    folder: string,
    signal: AbortSignal,
    onProgress: (progress: DownloadProgress) => void,
    quality: Quality,
  ): Promise<Downloaded>;
}

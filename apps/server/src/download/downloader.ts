import type { Downloaded } from './downloaded.ts';

export interface Downloader {
  /** Downloads a video into an empty folder. */
  download(
    url: string,
    folder: string,
    signal: AbortSignal,
  ): Promise<Downloaded>;
}

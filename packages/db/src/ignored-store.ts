import type { DownloadRow } from './download-row.ts';

/** Videos of a channel or playlist that are listed, but not downloaded. */
export interface IgnoredStore {
  /**
   * Keeps only the name of a video. Its files are up to the caller. Returns
   * false if the download went on since the row was read.
   */
  add(row: DownloadRow): Promise<boolean>;
  /** The user wants these. Returns false if none of them was ignored. */
  queue(ownerId: string, ids: string[]): Promise<boolean>;
}

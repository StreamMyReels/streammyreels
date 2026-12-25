import type { DownloadRow } from './download-row.ts';

/** Videos of a channel or playlist that are listed, but not downloaded. */
export interface IgnoredStore {
  /**
   * Keeps only the name of a video. Returns the files that are left to
   * delete, or nothing if the download went on since the row was read.
   */
  add(row: DownloadRow): Promise<string[] | undefined>;
  /** The user wants these, also if newer ones arrive. Returns false if none of them was ignored. */
  queue(ownerId: string, ids: string[]): Promise<boolean>;
}

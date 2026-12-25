import type { DownloadRow } from './download-row.ts';

/** Follows what happens to videos at their source. */
export interface VersionStore {
  /**
   * Of all owners: the latest version that waits longest for a look at its
   * source. Leaves out channels and playlists that are not followed.
   */
  nextToRecheck(lastCheckBefore: Date): Promise<DownloadRow | undefined>;
  /** Notes a look at the source, and whether the video was gone, if known. */
  finishRecheck(row: DownloadRow, gone?: boolean): Promise<void>;
  /** Queues a newer version. The old one gets its number when that is done. */
  addVersion(old: DownloadRow): Promise<void>;
}

import type { DownloadProgress } from './download-progress.ts';
import type { DownloadResult } from './download-result.ts';
import type { DownloadRow } from './download-row.ts';

/** Where downloads are kept. */
export interface Store {
  /** Adds a single video. */
  add(ownerId: string, url: string): Promise<DownloadRow>;
  /** Adds videos to a channel or playlist. Skips those that it has already. */
  addMany(
    ownerId: string,
    videos: { url: string; title: string | null }[],
    subscriptionId: string,
    status?: 'queued' | 'ignored',
  ): Promise<void>;
  /** Newest first. */
  list(ownerId: string): Promise<DownloadRow[]>;
  get(ownerId: string, id: string): Promise<DownloadRow | undefined>;
  /**
   * Also stops a newer version that is not there yet. Returns the files that
   * are left to delete, or nothing if there is no such download.
   */
  remove(ownerId: string, id: string): Promise<string[] | undefined>;
  /** Everyone who has queued downloads that are not paused. */
  waitingOwners(): Promise<string[]>;
  /** Takes the oldest queued download of an owner. Safe with several callers. */
  claim(ownerId: string): Promise<DownloadRow | undefined>;
  /** Of all owners: queued downloads that still need a name. */
  listUnnamed(addedBefore: Date): Promise<DownloadRow[]>;
  /**
   * Returns false if the download was removed or ignored in the meantime, or
   * if this is not its latest attempt.
   */
  progress(
    id: string,
    progress: DownloadProgress,
    attempt?: string | null,
  ): Promise<boolean>;
  /** Returns false in the same cases. */
  finish(
    id: string,
    result: DownloadResult,
    attempt?: string | null,
  ): Promise<boolean>;
  /** Counts the downloads of all owners. Leaves out a status without any. */
  countByStatus(): Promise<Partial<Record<DownloadRow['status'], number>>>;
  /** Queues downloads that a stopped worker left unfinished. Returns these. */
  requeueRunning(): Promise<DownloadRow[]>;
}

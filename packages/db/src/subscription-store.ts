import type { UpdateSubscription } from '@streammyreels/shared';
import type { DownloadRow } from './download-row.ts';
import type { NewSubscription } from './new-subscription.ts';
import type { SubscriptionRow } from './subscription-row.ts';
import type { SubscriptionSummary } from './subscription-summary.ts';

/** Where channels and playlists are kept, followed or not. */
export interface SubscriptionStore {
  /** Returns nothing if the owner has the link already. */
  add(
    ownerId: string,
    subscription: NewSubscription,
  ): Promise<SubscriptionRow | undefined>;
  find(ownerId: string, url: string): Promise<SubscriptionRow | undefined>;
  /** By title. */
  list(ownerId: string): Promise<SubscriptionSummary[]>;
  /** Also asks for a check. */
  update(
    ownerId: string,
    id: string,
    changes: UpdateSubscription,
  ): Promise<boolean>;
  /**
   * Removes it with all its downloads, also old versions. Returns these, so
   * that their files can be deleted.
   */
  remove(ownerId: string, id: string): Promise<DownloadRow[] | undefined>;
  /** Asks for a check of everything the owner follows. */
  requestCheck(ownerId: string): Promise<void>;
  /** Everyone who follows something. */
  owners(): Promise<string[]>;
  /** The one that waits longest for a check, if any. */
  nextDue(
    ownerId: string,
    lastCheckBefore: Date,
  ): Promise<SubscriptionRow | undefined>;
  /** Whether it is still there, and as it was when the row was read. */
  isCurrent(row: SubscriptionRow): Promise<boolean>;
  /** Does nothing if it changed since: then it needs another check. */
  finishCheck(row: SubscriptionRow, error: string | null): Promise<void>;
  /** Links of the videos that the subscription added before. */
  knownVideos(id: string): Promise<Set<string>>;
  addKnownVideos(id: string, urls: string[]): Promise<void>;
  forgetVideo(id: string, url: string): Promise<void>;
  /**
   * Downloads that the subscription added and that may be removed: in no list,
   * not an old version, not ignored, not chosen by the user, and not deleted at
   * the source.
   */
  looseDownloads(id: string): Promise<DownloadRow[]>;
}

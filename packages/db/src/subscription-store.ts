import type { CreateSubscription } from '@streammyreels/shared';
import type { DownloadRow } from './download-row.ts';
import type { SubscriptionRow } from './subscription-row.ts';
import type { SubscriptionSummary } from './subscription-summary.ts';

/** Where followed channels and playlists are kept. */
export interface SubscriptionStore {
  /** Returns nothing if the owner follows the link already. */
  add(
    ownerId: string,
    subscription: CreateSubscription,
  ): Promise<SubscriptionRow | undefined>;
  /** By title. */
  list(ownerId: string): Promise<SubscriptionSummary[]>;
  /** Also asks for a check. */
  setKeep(ownerId: string, id: string, keep: number | null): Promise<boolean>;
  /** Stops following. The videos stay in the library. */
  remove(ownerId: string, id: string): Promise<boolean>;
  /** Asks for a check of everything the owner follows. */
  requestCheck(ownerId: string): Promise<void>;
  /** Everyone who follows something. */
  owners(): Promise<string[]>;
  /** The one that waits longest for a check, if any. */
  nextDue(
    ownerId: string,
    lastCheckBefore: Date,
  ): Promise<SubscriptionRow | undefined>;
  finishCheck(
    id: string,
    result: { videos: number } | { error: string },
  ): Promise<void>;
  /** Links of the videos that the subscription added before. */
  knownVideos(id: string): Promise<Set<string>>;
  addKnownVideos(id: string, urls: string[]): Promise<void>;
  forgetVideo(id: string, url: string): Promise<void>;
  /**
   * Downloads that the subscription added and that may be removed: in no list,
   * not an old version, and not deleted at the source.
   */
  looseDownloads(id: string): Promise<DownloadRow[]>;
}

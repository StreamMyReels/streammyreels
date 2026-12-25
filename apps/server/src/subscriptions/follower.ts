import { setTimeout as sleep } from 'node:timers/promises';
import type { SubscriptionRow } from '@streammyreels/db';
import { log } from '../log.ts';
import { removeVideo } from '../storage/index.ts';
import type { FollowerOptions } from './follower-options.ts';

/** Looks for new videos in the channels and playlists that users follow. */
export class Follower {
  readonly #options: FollowerOptions;

  constructor(options: FollowerOptions) {
    this.#options = options;
  }

  /** Runs until the signal aborts. */
  async run(): Promise<void> {
    const { signal, pollMs = 2000 } = this.#options;
    while (!signal.aborted) {
      try {
        if (await this.#checkNext()) continue;
      } catch (error) {
        log('follower error', { error: String(error) });
      }
      await sleep(pollMs, undefined, { signal }).catch(() => {});
    }
  }

  /** Checks one subscription of each owner, so that nobody waits for all others. */
  async #checkNext(): Promise<boolean> {
    const { subscriptions, userSettings, signal } = this.#options;
    let found = false;
    for (const ownerId of await subscriptions.owners()) {
      if (signal.aborted) break;
      const { checkEveryMinutes } = await userSettings.get(ownerId);
      const due = new Date(Date.now() - checkEveryMinutes * 60_000);
      const row = await subscriptions.nextDue(ownerId, due);
      if (!row) continue;
      found = true;
      await this.#check(row);
    }
    return found;
  }

  async #check(row: SubscriptionRow): Promise<void> {
    const { subscriptions, signal } = this.#options;
    try {
      const videos = await this.#update(row);
      await subscriptions.finishCheck(row, null);
      log('subscription checked', { id: row.id, videos });
    } catch (cause) {
      if (signal.aborted) return;
      const error = cause instanceof Error ? cause.message : String(cause);
      log('subscription failed', { id: row.id, error });
      await subscriptions.finishCheck(row, error);
    }
  }

  /** Returns how many videos it should have. */
  async #update(row: SubscriptionRow): Promise<number> {
    const { id, ownerId, url, keep } = row;
    const { store, subscriptions, links, signal } = this.#options;
    const found = await links.read(url, signal, {
      limit: keep ?? undefined,
    });
    // The user changed it meanwhile: the next check does as they want.
    if (!(await subscriptions.isCurrent(row))) return 0;
    const wanted = found.videos.slice(0, keep ?? undefined);
    const known = await subscriptions.knownVideos(id);
    // A video that the user removed stays known, so it does not come back.
    const fresh = wanted.filter((video) => !known.has(video.url));
    if (fresh.length > 0) {
      await store.addMany(ownerId, fresh, id);
      await subscriptions.addKnownVideos(
        id,
        fresh.map((video) => video.url),
      );
    }
    if (keep !== null) {
      await this.#removeOlder(row, new Set(wanted.map((video) => video.url)));
    }
    return wanted.length;
  }

  /**
   * Removes videos that newer ones pushed out. Those that the site no longer
   * has stay: this may be the only copy.
   */
  async #removeOlder(row: SubscriptionRow, wanted: Set<string>): Promise<void> {
    const { store, storage, subscriptions, links, signal } = this.#options;
    const { id, url } = row;
    const older = async () =>
      (await subscriptions.looseDownloads(id)).filter(
        (download) => !wanted.has(download.url),
      );
    if ((await older()).length === 0) return;
    const { videos } = await links.read(url, signal);
    const onSite = new Set(videos.map((video) => video.url));
    if (!(await subscriptions.isCurrent(row))) return;
    // Asked again: reading takes a while, and some may be in a list by now.
    for (const download of await older()) {
      if (!onSite.has(download.url)) continue;
      const removed = await store.remove(download.ownerId, download.id);
      if (removed?.storageKey) await removeVideo(storage, removed.storageKey);
      // It may come back when the user keeps more.
      await subscriptions.forgetVideo(id, download.url);
    }
  }
}

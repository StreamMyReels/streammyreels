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
      await this.#removeOlder(row, keep, wanted);
    }
    return wanted.length;
  }

  /**
   * Removes videos that newer ones pushed out. Those that the site no longer
   * has stay: this may be the only copy.
   */
  async #removeOlder(
    row: SubscriptionRow,
    keep: number,
    newest: { url: string }[],
  ): Promise<void> {
    const { store, storage, subscriptions, links, signal } = this.#options;
    const { id, url } = row;
    let wanted = new Set(newest.map((video) => video.url));
    const older = async () =>
      (await subscriptions.looseDownloads(id)).filter(
        (download) => !wanted.has(download.url),
      );
    if ((await older()).length === 0) return;
    const { videos } = await links.read(url, signal);
    // From the same answer, as the first one may have been incomplete.
    wanted = new Set(videos.slice(0, keep).map((video) => video.url));
    const onSite = new Set(videos.map((video) => video.url));
    if (!(await subscriptions.isCurrent(row))) return;
    // Asked again: reading takes a while, and some may be in a list by now.
    for (const download of await older()) {
      if (!onSite.has(download.url)) continue;
      const removed = await store.remove(download.ownerId, download.id);
      for (const key of removed ?? []) await removeVideo(storage, key);
      // It may come back when the user keeps more.
      await subscriptions.forgetVideo(id, download.url);
    }
  }
}

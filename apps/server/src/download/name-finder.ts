import { setTimeout as sleep } from 'node:timers/promises';
import type { Store } from '@streammyreels/db';
import { log } from '../log.ts';
import type { LinkReader } from './link-reader.ts';

// A download that starts at once finds its name by itself.
const GRACE_MS = 2000;

/** Finds the names of videos that wait for their turn. */
export class NameFinder {
  readonly #store: Store;
  readonly #links: LinkReader;
  readonly #signal: AbortSignal;
  readonly #failed = new Set<string>();

  constructor(store: Store, links: LinkReader, signal: AbortSignal) {
    this.#store = store;
    this.#links = links;
    this.#signal = signal;
  }

  /** Runs until the signal aborts. */
  async run(): Promise<void> {
    const signal = this.#signal;
    while (!signal.aborted) {
      const found = await this.findNext(new Date(Date.now() - GRACE_MS)).catch(
        (error) => log('name finder error', { error: String(error) }),
      );
      if (!found) await sleep(1000, undefined, { signal }).catch(() => {});
    }
  }

  /** Returns false if there is nothing to do. */
  async findNext(addedBefore: Date): Promise<boolean> {
    const rows = await this.#store.listUnnamed(addedBefore);
    const row = rows.find(({ id }) => !this.#failed.has(id));
    if (!row) return false;
    try {
      const { title, videos } = await this.#links.read(row.url, this.#signal);
      const duration = videos[0]?.duration;
      await this.#store.progress(row.id, {
        title,
        duration: duration ? Math.round(duration) : null,
      });
    } catch {
      // The download will tell what is wrong with the link.
      this.#failed.add(row.id);
    }
    return true;
  }
}

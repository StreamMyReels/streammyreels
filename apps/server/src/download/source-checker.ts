import { setTimeout as sleep } from 'node:timers/promises';
import type { DownloadRow, Store, VersionStore } from '@streammyreels/db';
import { log } from '../log.ts';
import { isGone } from './is-gone.ts';
import type { LinkReader } from './link-reader.ts';

interface Options {
  store: Store;
  versions: VersionStore;
  links: LinkReader;
  checkEveryMs: number;
  /** Stops the checker. */
  signal: AbortSignal;
  /** Time between two videos, so that sites do not block us. */
  pauseMs?: number;
}

/** Finds out which videos were deleted or replaced at their source. */
export class SourceChecker {
  readonly #options: Options;

  constructor(options: Options) {
    this.#options = options;
  }

  /** Runs until the signal aborts. */
  async run(): Promise<void> {
    const { checkEveryMs, signal, pauseMs = 20_000 } = this.#options;
    while (!signal.aborted) {
      await this.checkNext(new Date(Date.now() - checkEveryMs)).catch((error) =>
        log('source checker error', { error: String(error) }),
      );
      await sleep(pauseMs, undefined, { signal }).catch(() => {});
    }
  }

  /** Returns false if there is nothing to do. */
  async checkNext(lastCheckBefore: Date): Promise<boolean> {
    const { store, versions, links, signal } = this.#options;
    const row = await versions.nextToRecheck(lastCheckBefore);
    if (!row) return false;
    try {
      const { kind, videos } = await links.read(row.url, signal);
      const duration = kind === 'video' ? videos[0]?.duration : undefined;
      if (duration && !row.duration) {
        // Something to compare with the next time.
        await store.progress(row.id, { duration: Math.round(duration) });
      } else if (isOtherLength(row, duration)) {
        await versions.addVersion(row);
        log('video changed at its source', { id: row.id });
      }
      await versions.finishRecheck(row, false);
    } catch (cause) {
      if (signal.aborted) return false;
      const error = cause instanceof Error ? cause.message : String(cause);
      const gone = isGone(error);
      log('source not readable', { id: row.id, gone, error });
      // Without a clear answer, what is known about the video stays.
      await versions.finishRecheck(row, gone || undefined);
    }
    return true;
  }
}

/** Sites do not tell when a video was replaced, but its length gives it away. */
function isOtherLength(row: DownloadRow, duration?: number | null): boolean {
  if (!row.duration || !duration) return false;
  // Sites round in different ways.
  return Math.abs(row.duration - duration) > 1.5;
}

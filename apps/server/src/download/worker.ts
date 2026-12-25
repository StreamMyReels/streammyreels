import { mkdir, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { DownloadRow } from '@streammyreels/db';
import { log } from '../log.ts';
import { removeVideo, thumbnailKey } from '../storage/index.ts';
import { ProgressWriter } from './progress-writer.ts';
import type { WorkerOptions } from './worker-options.ts';

/** Processes queued downloads. */
export class Worker {
  readonly #options: WorkerOptions;
  /** Running downloads by owner. */
  readonly #active = new Map<string, Set<Promise<void>>>();
  /** Ends the wait for new work early. */
  #wake = new AbortController();

  constructor(options: WorkerOptions) {
    this.#options = options;
  }

  /** Runs until the signal aborts. */
  async run(): Promise<void> {
    const { store, storage, tempDir, signal, pollMs = 1000 } = this.#options;
    // Assumes this is the only worker: nothing else can be running these.
    for (const { ownerId, attempt } of await store.requeueRunning()) {
      // It may have stopped just before the file was noted.
      if (attempt) await storage.removeAll(`${ownerId}/${attempt}`);
    }
    await rm(tempDir, { recursive: true, force: true });
    while (!signal.aborted) {
      this.#wake = new AbortController();
      await this.#startWaiting().catch((error) =>
        log('worker error', { error: String(error) }),
      );
      const until = AbortSignal.any([signal, this.#wake.signal]);
      await sleep(pollMs, undefined, { signal: until }).catch(() => {});
    }
    await Promise.all([...this.#active.values()].flatMap((set) => [...set]));
  }

  /** Starts as many downloads of each owner as their settings allow. */
  async #startWaiting(): Promise<void> {
    const { store, userSettings, signal } = this.#options;
    for (const ownerId of await store.waitingOwners()) {
      const { activeDownloads } = await userSettings.get(ownerId);
      const active = this.#active.get(ownerId) ?? new Set();
      this.#active.set(ownerId, active);
      while (active.size < activeDownloads && !signal.aborted) {
        const row = await store.claim(ownerId);
        if (!row) break;
        const work = this.#process(row)
          .catch((error) => log('worker error', { error: String(error) }))
          .finally(() => {
            active.delete(work);
            this.#wake.abort();
          });
        active.add(work);
      }
    }
  }

  async #process(row: DownloadRow): Promise<void> {
    const { store, tempDir, signal, metrics } = this.#options;
    const start = performance.now();
    const seconds = () => (performance.now() - start) / 1000;
    const folder = join(tempDir, row.attempt ?? row.id);
    try {
      await mkdir(folder, { recursive: true });
      const language = await this.#fetch(row, folder);
      metrics?.onDownload('done', seconds());
      log('download done', { id: row.id });
      // The video can be played in the meantime.
      await this.#addTranscript(row, language, folder);
    } catch (error) {
      // Stopping: leave it as running, so the next start queues it again.
      if (signal.aborted) return;
      const message = error instanceof Error ? error.message : String(error);
      metrics?.onDownload('failed', seconds());
      log('download failed', { id: row.id, error: message });
      await store.finish(
        row.id,
        { status: 'failed', error: message },
        row.attempt,
      );
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }

  /** Returns the language of the video, if known. */
  async #fetch(row: DownloadRow, folder: string): Promise<string | undefined> {
    const { store, storage, downloader, checker, userSettings, signal } =
      this.#options;
    const { quality } = await userSettings.get(row.ownerId);
    const gone = new AbortController();
    const progress = new ProgressWriter(store, row, () => gone.abort());
    let seconds: number | null | undefined;
    const { title, file, language } = await downloader
      .download(
        row.url,
        folder,
        AbortSignal.any([signal, gone.signal]),
        (p) => {
          seconds = p.duration ?? seconds;
          progress.add(p);
        },
        quality,
      )
      .finally(() => progress.stop());
    const length = await checker.check(file, seconds ?? undefined, signal);
    const storageKey = `${row.ownerId}/${row.attempt ?? row.id}${extname(file)}`;
    try {
      // Many videos start with a black or a title screen.
      await this.#addThumbnail(
        file,
        join(folder, 'thumbnail.jpg'),
        length / 10,
        storageKey,
      );
      await storage.save(file, storageKey);
      const kept = await store.finish(
        row.id,
        { status: 'done', title, storageKey },
        row.attempt,
      );
      if (!kept) throw new Error('Removed while it was downloading');
    } catch (error) {
      // The next try uses another name.
      await removeVideo(storage, storageKey);
      throw error;
    }
    return language;
  }

  async #addTranscript(
    row: DownloadRow,
    language: string | undefined,
    folder: string,
  ): Promise<void> {
    const { transcripts, transcriptReader, signal } = this.#options;
    try {
      const lines = await transcriptReader.read(
        row.url,
        language,
        folder,
        signal,
      );
      if (lines.length > 0) await transcripts.save(row, lines);
    } catch (error) {
      // Many videos have none, and this one may be gone by now.
      log('no transcript', { id: row.id, error: String(error) });
    }
  }

  async #addThumbnail(
    video: string,
    thumbnail: string,
    atSeconds: number,
    storageKey: string,
  ): Promise<void> {
    const { storage, thumbnailer, signal } = this.#options;
    try {
      await thumbnailer.create(video, thumbnail, atSeconds, signal);
      await storage.save(thumbnail, thumbnailKey(storageKey));
    } catch (error) {
      // Sound files have no picture. The video itself is fine.
      log('no thumbnail', { storageKey, error: String(error) });
    }
  }
}

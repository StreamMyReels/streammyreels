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

  constructor(options: WorkerOptions) {
    this.#options = options;
  }

  /** Runs until the signal aborts. */
  async run(): Promise<void> {
    const { store, tempDir, concurrency } = this.#options;
    // Assumes this is the only worker: nothing else can be running these.
    await store.requeueRunning();
    await rm(tempDir, { recursive: true, force: true });
    await Promise.all(Array.from({ length: concurrency }, () => this.#loop()));
  }

  async #loop(): Promise<void> {
    const { store, signal, pollMs = 1000 } = this.#options;
    while (!signal.aborted) {
      try {
        const row = await store.claim();
        if (row) {
          await this.#process(row);
          continue;
        }
      } catch (error) {
        log('worker error', { error: String(error) });
      }
      await sleep(pollMs, undefined, { signal }).catch(() => {});
    }
  }

  async #process(row: DownloadRow): Promise<void> {
    const { store, tempDir, signal, metrics } = this.#options;
    const start = performance.now();
    const seconds = () => (performance.now() - start) / 1000;
    const folder = join(tempDir, row.id);
    try {
      await mkdir(folder, { recursive: true });
      await this.#fetch(row, folder);
      metrics?.onDownload('done', seconds());
      log('download done', { id: row.id });
    } catch (error) {
      // Stopping: leave it as running, so the next start queues it again.
      if (signal.aborted) return;
      const message = error instanceof Error ? error.message : String(error);
      metrics?.onDownload('failed', seconds());
      log('download failed', { id: row.id, error: message });
      await store.finish(row.id, { status: 'failed', error: message });
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }

  async #fetch(row: DownloadRow, folder: string): Promise<void> {
    const { store, storage, downloader, checker, signal } = this.#options;
    const gone = new AbortController();
    const progress = new ProgressWriter(store, row.id, () => gone.abort());
    let seconds: number | null | undefined;
    const { title, file } = await downloader
      .download(
        row.url,
        folder,
        AbortSignal.any([signal, gone.signal]),
        (p) => {
          seconds = p.duration ?? seconds;
          progress.add(p);
        },
      )
      .finally(() => progress.stop());
    const length = await checker.check(file, seconds ?? undefined, signal);
    const storageKey = `${row.ownerId}/${row.id}${extname(file)}`;
    // Many videos start with a black or a title screen.
    await this.#addThumbnail(
      file,
      join(folder, 'thumbnail.jpg'),
      length / 10,
      storageKey,
    );
    await storage.save(file, storageKey);
    const kept = await store.finish(row.id, {
      status: 'done',
      title,
      storageKey,
    });
    if (!kept) await removeVideo(storage, storageKey);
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

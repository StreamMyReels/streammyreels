import type { DownloadProgress, DownloadRow, Store } from '@streammyreels/db';

/** Saves the progress of one download, without writing all the time. */
export class ProgressWriter {
  readonly #store: Store;
  readonly #row: DownloadRow;
  readonly #onGone: () => void;
  readonly #everyMs: number;
  #news: DownloadProgress = {};
  #timer: NodeJS.Timeout | undefined;
  #saving: Promise<void> = Promise.resolve();

  /** Calls onGone when the download was removed in the meantime. */
  constructor(
    store: Store,
    row: DownloadRow,
    onGone: () => void,
    everyMs = 1000,
  ) {
    this.#store = store;
    this.#row = row;
    this.#onGone = onGone;
    this.#everyMs = everyMs;
  }

  add(news: DownloadProgress): void {
    // Names are worth showing at once.
    const delay = news.title ? 0 : this.#everyMs;
    this.#news = { ...this.#news, ...news };
    this.#timer ??= setTimeout(() => {
      this.#timer = undefined;
      this.#saving = this.#save();
    }, delay);
  }

  /** Saves what is left. Nothing is written after this. */
  async stop(): Promise<void> {
    clearTimeout(this.#timer);
    await this.#saving;
    if (Object.keys(this.#news).length > 0) await this.#save();
  }

  async #save(): Promise<void> {
    const news = this.#news;
    this.#news = {};
    try {
      const { id, attempt } = this.#row;
      if (!(await this.#store.progress(id, news, attempt))) this.#onGone();
    } catch {
      // The next one tries again. The download itself is not affected.
    }
  }
}

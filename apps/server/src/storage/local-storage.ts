import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import type { Readable } from 'node:stream';
import type { Storage } from './storage.ts';

/** Keeps files in a folder of this machine. */
export class LocalStorage implements Storage {
  readonly #root: string;

  constructor(root: string) {
    this.#root = root;
  }

  async save(file: string, key: string): Promise<void> {
    const target = this.#path(key);
    await mkdir(dirname(target), { recursive: true });
    try {
      await rename(file, target);
    } catch (error) {
      // Another file system, for example a separately mounted folder.
      if ((error as NodeJS.ErrnoException).code !== 'EXDEV') throw error;
      await copyFile(file, target);
    }
  }

  async size(key: string): Promise<number | undefined> {
    try {
      return (await stat(this.#path(key))).size;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
  }

  read(key: string, start: number, end: number): Readable {
    return createReadStream(this.#path(key), { start, end });
  }

  async remove(key: string): Promise<void> {
    await rm(this.#path(key), { force: true });
  }

  async removeAll(prefix: string): Promise<void> {
    const folder = dirname(prefix);
    const names = await readdir(this.#path(folder)).catch(() => []);
    for (const name of names) {
      if (name.startsWith(basename(prefix))) {
        await this.remove(join(folder, name));
      }
    }
  }

  #path(key: string): string {
    return join(this.#root, key);
  }
}

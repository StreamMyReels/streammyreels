import type { Readable } from 'node:stream';

/** Keys are made by the server, never taken from user input. */
export interface Storage {
  /** Moves a finished local file into storage. */
  save(file: string, key: string): Promise<void>;
  /** Size in bytes, or undefined if there is no such file. */
  size(key: string): Promise<number | undefined>;
  /** Reads the bytes from start to end, both included. */
  read(key: string, start: number, end: number): Readable;
  remove(key: string): Promise<void>;
  /** Removes all files whose key starts like this. */
  removeAll(prefix: string): Promise<void>;
}

import type { Lookup } from '@streammyreels/shared';

export interface LinkReader {
  /** Finds out what a link leads to, without downloading it. */
  read(url: string, signal: AbortSignal, limit?: number): Promise<Lookup>;
}

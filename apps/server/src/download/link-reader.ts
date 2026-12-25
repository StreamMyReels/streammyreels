import type { Lookup } from '@streammyreels/shared';
import type { ReadOptions } from './read-options.ts';

export interface LinkReader {
  /** Finds out what a link leads to, without downloading it. */
  read(
    url: string,
    signal: AbortSignal,
    options?: ReadOptions,
  ): Promise<Lookup>;
}

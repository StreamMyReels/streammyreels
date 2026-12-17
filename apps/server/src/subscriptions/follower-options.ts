import type { Database } from '@streammyreels/db';
import type { LinkReader } from '../download/index.ts';
import type { Storage } from '../storage/index.ts';

export interface FollowerOptions
  extends Pick<Database, 'store' | 'subscriptions'> {
  storage: Storage;
  links: LinkReader;
  checkEveryMs: number;
  /** Stops the follower. */
  signal: AbortSignal;
  pollMs?: number;
}

import type { Database } from '@streammyreels/db';
import type { LinkReader } from '../download/index.ts';
import type { UserSettings } from '../settings/index.ts';
import type { Storage } from '../storage/index.ts';

export interface FollowerOptions
  extends Pick<Database, 'store' | 'subscriptions'> {
  storage: Storage;
  links: LinkReader;
  userSettings: UserSettings;
  /** Stops the follower. */
  signal: AbortSignal;
  pollMs?: number;
}

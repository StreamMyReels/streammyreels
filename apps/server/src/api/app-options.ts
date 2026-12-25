import type { Database } from '@streammyreels/db';
import type { Config } from '../config.ts';
import type { LinkReader } from '../download/index.ts';
import type { Metrics } from '../metrics/index.ts';
import type { UserSettings } from '../settings/index.ts';
import type { Storage } from '../storage/index.ts';

export interface AppOptions
  extends Pick<Config, 'WEB_DIR' | 'CORS_ORIGIN' | 'ALLOWED_HOSTS'>,
    Pick<
      Database,
      | 'store'
      | 'ignored'
      | 'subscriptions'
      | 'watching'
      | 'transcripts'
      | 'lists'
    > {
  storage: Storage;
  links: LinkReader;
  userSettings: UserSettings;
  metrics?: Metrics | undefined;
}

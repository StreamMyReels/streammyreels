import type { Store } from '@streammyreels/db';
import type { Config } from '../config.ts';
import type { Metrics } from '../metrics/index.ts';
import type { Storage } from '../storage/index.ts';

export interface AppOptions extends Pick<Config, 'WEB_DIR' | 'CORS_ORIGIN'> {
  store: Store;
  storage: Storage;
  metrics?: Metrics | undefined;
}

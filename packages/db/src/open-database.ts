import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';
import type { Database } from './database.ts';
import { DrizzleIgnoredStore } from './drizzle-ignored-store.ts';
import { DrizzleListStore } from './drizzle-list-store.ts';
import { DrizzleSettingsStore } from './drizzle-settings-store.ts';
import { DrizzleStore } from './drizzle-store.ts';
import { DrizzleSubscriptionStore } from './drizzle-subscription-store.ts';
import { DrizzleTranscriptStore } from './drizzle-transcript-store.ts';
import { DrizzleVersionStore } from './drizzle-version-store.ts';
import { DrizzleWatchStore } from './drizzle-watch-store.ts';
import type * as schema from './sqlite.ts';

/** Puts the stores on a database that has its tables. */
export const openDatabase = (
  db: SqliteRemoteDatabase,
  tables: typeof schema,
  close: () => void,
): Database => ({
  store: new DrizzleStore(db, tables),
  ignored: new DrizzleIgnoredStore(db, tables),
  subscriptions: new DrizzleSubscriptionStore(db, tables),
  versions: new DrizzleVersionStore(db, tables),
  watching: new DrizzleWatchStore(db, tables),
  transcripts: new DrizzleTranscriptStore(db, tables),
  lists: new DrizzleListStore(db, tables),
  settings: new DrizzleSettingsStore(db, tables),
  close,
});

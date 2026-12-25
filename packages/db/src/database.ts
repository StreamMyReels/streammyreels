import type { IgnoredStore } from './ignored-store.ts';
import type { ListStore } from './list-store.ts';
import type { SettingsStore } from './settings-store.ts';
import type { Store } from './store.ts';
import type { SubscriptionStore } from './subscription-store.ts';
import type { TranscriptStore } from './transcript-store.ts';
import type { VersionStore } from './version-store.ts';
import type { WatchStore } from './watch-store.ts';

/** An open database. */
export interface Database {
  store: Store;
  ignored: IgnoredStore;
  subscriptions: SubscriptionStore;
  versions: VersionStore;
  watching: WatchStore;
  transcripts: TranscriptStore;
  lists: ListStore;
  settings: SettingsStore;
  close: () => void;
}

import type { ListStore } from './list-store.ts';
import type { SettingsStore } from './settings-store.ts';
import type { Store } from './store.ts';
import type { SubscriptionStore } from './subscription-store.ts';

/** An open database. */
export interface Database {
  store: Store;
  subscriptions: SubscriptionStore;
  lists: ListStore;
  settings: SettingsStore;
  close: () => void;
}

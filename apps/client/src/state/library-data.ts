import type {
  Download,
  Settings,
  Subscription,
  VideoList,
} from '@streammyreels/shared';

/** What the server has. Parts are undefined until they arrive. */
export interface LibraryData {
  downloads: Download[] | undefined;
  subscriptions: Subscription[] | undefined;
  lists: VideoList[] | undefined;
  settings: Settings | undefined;
  offline: boolean;
  /** Gets everything anew, after a change. */
  refresh: () => Promise<void>;
}

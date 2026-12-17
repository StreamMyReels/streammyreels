import type { UpdateSettings } from '@streammyreels/shared';

/** Where the settings of each user are kept. */
export interface SettingsStore {
  /** Only what the owner has set. */
  get(ownerId: string): Promise<UpdateSettings>;
  set(ownerId: string, changes: UpdateSettings): Promise<void>;
}

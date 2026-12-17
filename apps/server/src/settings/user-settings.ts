import type { SettingsStore } from '@streammyreels/db';
import type { Settings, UpdateSettings } from '@streammyreels/shared';

/** What each user has set, on top of the defaults of this server. */
export class UserSettings {
  readonly #store: SettingsStore;
  readonly #defaults: Settings;

  constructor(store: SettingsStore, defaults: Settings) {
    this.#store = store;
    this.#defaults = defaults;
  }

  async get(ownerId: string): Promise<Settings> {
    const { checkEveryMinutes = this.#defaults.checkEveryMinutes } =
      await this.#store.get(ownerId);
    return { checkEveryMinutes };
  }

  async change(ownerId: string, changes: UpdateSettings): Promise<Settings> {
    await this.#store.set(ownerId, changes);
    return await this.get(ownerId);
  }
}

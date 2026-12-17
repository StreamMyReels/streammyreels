import type { ListRow } from './list-row.ts';

/** Where the lists that users make are kept. */
export interface ListStore {
  add(ownerId: string, name: string): Promise<ListRow>;
  /** Oldest first. */
  list(ownerId: string): Promise<ListRow[]>;
  rename(ownerId: string, id: string, name: string): Promise<boolean>;
  /** Replaces the videos of a list. Leaves out those of other owners. */
  setItems(
    ownerId: string,
    id: string,
    downloadIds: string[],
  ): Promise<boolean>;
  /** Removes the list. Its videos stay in the library. */
  remove(ownerId: string, id: string): Promise<boolean>;
}

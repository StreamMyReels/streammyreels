/** Remembers what was played, and how far. */
export interface WatchStore {
  /** Returns false if there is no such download. */
  markWatched(ownerId: string, id: string): Promise<boolean>;
  /** Returns false if there is no such download. */
  savePosition(ownerId: string, id: string, seconds: number): Promise<boolean>;
}

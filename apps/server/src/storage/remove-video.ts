import type { Storage } from './storage.ts';
import { thumbnailKey } from './thumbnail-key.ts';

/** Deletes a stored video with its thumbnail. */
export async function removeVideo(
  storage: Storage,
  storageKey: string,
): Promise<void> {
  await storage.remove(storageKey);
  await storage.remove(thumbnailKey(storageKey));
}

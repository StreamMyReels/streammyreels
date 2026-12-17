/** Thumbnails sit next to their video. */
export const thumbnailKey = (storageKey: string): string =>
  `${storageKey.replace(/\.[^./]*$/, '')}.thumb.jpg`;

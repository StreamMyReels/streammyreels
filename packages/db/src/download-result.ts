/** How a download ended. */
export type DownloadResult =
  | { status: 'done'; title: string; storageKey: string }
  | { status: 'failed'; error: string };

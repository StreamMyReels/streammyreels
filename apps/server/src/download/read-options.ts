export interface ReadOptions {
  /** Reads only the first videos of a channel or playlist. */
  limit?: number | undefined;
  /** Reads the playlist around a video, if the link names both. */
  wholeList?: boolean;
}

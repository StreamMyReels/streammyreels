export interface Thumbnailer {
  /** Saves a picture of the video as a JPEG. Fails if there is no picture. */
  create(
    video: string,
    target: string,
    atSeconds: number,
    signal: AbortSignal,
  ): Promise<void>;
}

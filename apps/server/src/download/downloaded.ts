/** A video that has arrived on this machine. */
export interface Downloaded {
  title: string;
  file: string;
  /** What is spoken, as in "en", if the source says so. */
  language?: string | undefined;
}

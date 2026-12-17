export interface VideoChecker {
  /**
   * Fails with the reason if the file cannot be played from start to end.
   * Compares with the length that the site tells, if it does. Returns the
   * length in seconds.
   */
  check(
    file: string,
    expectedSeconds: number | undefined,
    signal: AbortSignal,
  ): Promise<number>;
}

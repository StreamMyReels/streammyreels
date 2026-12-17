/** Is told what happens, to measure it. */
export interface Metrics {
  onRequest(
    method: string,
    path: string,
    status: number,
    seconds: number,
  ): void;
  onDownload(result: 'done' | 'failed', seconds: number): void;
}

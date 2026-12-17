export function log(msg: string, fields: Record<string, unknown> = {}): void {
  console.log(
    JSON.stringify({ time: new Date().toISOString(), msg, ...fields }),
  );
}

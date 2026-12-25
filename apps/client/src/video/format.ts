/** As in 1:02:03 or 4:05. */
export function formatDuration(seconds: number): string {
  const parts = [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map(Math.floor)
    .slice(seconds < 3600 ? 1 : 0);
  return parts
    .map((part, i) => (i === 0 ? part : String(part).padStart(2, '0')))
    .join(':');
}

export function formatTimeLeft(seconds: number): string {
  if (seconds < 60) return `${seconds} s left`;
  const minutes = Math.round(seconds / 60);
  return minutes < 60
    ? `${minutes} min left`
    : `${(minutes / 60).toFixed(1)} h left`;
}

/** As in "340 of 920 MB". */
export function formatPart(percent: number, totalBytes: number): string {
  const [unit, size] =
    totalBytes >= 1e9 ? (['GB', 1e9] as const) : (['MB', 1e6] as const);
  const digits = unit === 'GB' ? 1 : 0;
  const total = totalBytes / size;
  const part = (total * percent) / 100;
  return `${part.toFixed(digits)} of ${total.toFixed(digits)} ${unit}`;
}

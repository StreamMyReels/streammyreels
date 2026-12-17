const units = [
  { name: 'week', minutes: 10080 },
  { name: 'day', minutes: 1440 },
  { name: 'hour', minutes: 60 },
  { name: 'minute', minutes: 1 },
];

/** As in "30 minutes", "1 hour" or "90 minutes". */
export function describeMinutes(minutes: number): string {
  for (const unit of units) {
    if (minutes % unit.minutes !== 0) continue;
    const count = minutes / unit.minutes;
    return `${count} ${unit.name}${count === 1 ? '' : 's'}`;
  }
  return `${minutes} minutes`;
}

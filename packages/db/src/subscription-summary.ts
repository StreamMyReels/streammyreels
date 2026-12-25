import type { SubscriptionRow } from './subscription-row.ts';

/** A subscription with the state of its videos. */
export interface SubscriptionSummary extends SubscriptionRow {
  videos: number;
  downloaded: number;
  ignored: number;
  unwatched: number;
}

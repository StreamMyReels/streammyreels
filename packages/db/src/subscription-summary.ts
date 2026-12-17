import type { SubscriptionRow } from './subscription-row.ts';

/** A subscription with the state of its videos. */
export interface SubscriptionSummary extends SubscriptionRow {
  downloaded: number;
  unwatched: number;
}

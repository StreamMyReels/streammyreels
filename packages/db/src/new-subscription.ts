import type { CreateSubscription } from '@streammyreels/shared';

/** A channel or playlist to add, without its videos. */
export interface NewSubscription
  extends Omit<CreateSubscription, 'chosen' | 'ignored'> {
  followed: boolean;
}

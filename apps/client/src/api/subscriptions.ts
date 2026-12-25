import {
  type CreateSubscription,
  type Subscription,
  subscriptionSchema,
  type UpdateSubscription,
} from '@streammyreels/shared';
import { request } from './request';

export async function listSubscriptions(): Promise<Subscription[]> {
  const res = await request('GET', '/subscriptions');
  return subscriptionSchema.array().parse(await res.json());
}

/** Follows it, or only downloads the chosen videos. */
export const addSubscription = (body: CreateSubscription) =>
  request('POST', '/subscriptions', body);

export const updateSubscription = (id: string, body: UpdateSubscription) =>
  request('PATCH', `/subscriptions/${id}`, body);

/** Also deletes all its videos. */
export const removeSubscription = (id: string) =>
  request('DELETE', `/subscriptions/${id}`);

export const checkSubscriptions = () =>
  request('POST', '/subscriptions/check', {});

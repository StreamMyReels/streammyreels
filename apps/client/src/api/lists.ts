import {
  type CreateList,
  type UpdateList,
  type VideoList,
  videoListSchema,
} from '@streammyreels/shared';
import { request } from './request';

export async function listLists(): Promise<VideoList[]> {
  const res = await request('GET', '/lists');
  return videoListSchema.array().parse(await res.json());
}

export async function addList(body: CreateList): Promise<VideoList> {
  const res = await request('POST', '/lists', body);
  return videoListSchema.parse(await res.json());
}

export const updateList = (id: string, body: UpdateList) =>
  request('PATCH', `/lists/${id}`, body);

export const removeList = (id: string) => request('DELETE', `/lists/${id}`);

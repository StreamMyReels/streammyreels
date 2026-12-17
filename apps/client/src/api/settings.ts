import {
  type Settings,
  settingsSchema,
  type UpdateSettings,
} from '@streammyreels/shared';
import { request } from './request';

export async function getSettings(): Promise<Settings> {
  const res = await request('GET', '/settings');
  return settingsSchema.parse(await res.json());
}

export async function changeSettings(body: UpdateSettings): Promise<Settings> {
  const res = await request('PATCH', '/settings', body);
  return settingsSchema.parse(await res.json());
}

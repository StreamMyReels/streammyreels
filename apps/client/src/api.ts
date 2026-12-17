import {
  type CreateDownload,
  type Download,
  downloadSchema,
} from '@streammyreels/shared';

// Empty means same origin: the server also serves the web build.
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${API_URL}/api${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `The server answered ${res.status}`);
  }
  return res;
}

export async function listDownloads(): Promise<Download[]> {
  const res = await request('/downloads');
  return downloadSchema.array().parse(await res.json());
}

export async function addDownload(body: CreateDownload): Promise<void> {
  await request('/downloads', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function removeDownload(id: string): Promise<void> {
  await request(`/downloads/${id}`, { method: 'DELETE' });
}

export const thumbnailUrl = (id: string) =>
  `${API_URL}/api/downloads/${id}/thumbnail`;

export const fileUrl = (id: string) => `${API_URL}/api/downloads/${id}/file`;

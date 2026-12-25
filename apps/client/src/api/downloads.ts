import {
  type CreateDownload,
  type CreateLookup,
  type Download,
  downloadSchema,
  type Lookup,
  lookupSchema,
  type TranscriptLine,
  transcriptLineSchema,
} from '@streammyreels/shared';
import { API_URL, request } from './request';

export async function listDownloads(): Promise<Download[]> {
  const res = await request('GET', '/downloads');
  return downloadSchema.array().parse(await res.json());
}

export async function lookUp(body: CreateLookup): Promise<Lookup> {
  const res = await request('POST', '/lookups', body);
  return lookupSchema.parse(await res.json());
}

export const addDownload = (body: CreateDownload) =>
  request('POST', '/downloads', body);

/** Downloads a video that was only listed. */
export const queueDownload = (id: string) =>
  request('PUT', `/downloads/${id}/queued`, {});

export const markWatched = (id: string) =>
  request('PUT', `/downloads/${id}/watched`, {});

/** Remembers where to go on playing. */
export const savePosition = (id: string, seconds: number) =>
  request('PUT', `/downloads/${id}/position`, { seconds });

/** What is said in a video. Fails if nobody knows. */
export async function getTranscript(id: string): Promise<TranscriptLine[]> {
  const res = await request('GET', `/downloads/${id}/transcript`);
  return transcriptLineSchema.array().parse(await res.json());
}

export const removeDownload = (id: string) =>
  request('DELETE', `/downloads/${id}`);

export const thumbnailUrl = (id: string) =>
  `${API_URL}/api/downloads/${id}/thumbnail`;

export const fileUrl = (id: string) => `${API_URL}/api/downloads/${id}/file`;

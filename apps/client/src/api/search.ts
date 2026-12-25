import { type SearchResult, searchResultSchema } from '@streammyreels/shared';
import { request } from './request';

/** Finds videos by what is said in them. */
export async function searchSpoken(text: string): Promise<SearchResult[]> {
  const res = await request('GET', `/search?q=${encodeURIComponent(text)}`);
  return searchResultSchema.array().parse(await res.json());
}

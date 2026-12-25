import {
  type Download,
  type SearchResult,
  simpleText,
} from '@streammyreels/shared';
import { useEffect, useState } from 'react';
import { searchSpoken } from '../api';
import type { Match } from './match';

const WAIT_MS = 300;
const MIN_LETTERS = 2;

/** Undefined while there is nothing to look for, or no answer yet. */
export function useMatches(
  downloads: Download[],
  search: string,
): { matches: Match[] | undefined; error: string } {
  const [spoken, setSpoken] = useState<SearchResult[]>();
  const [error, setError] = useState('');
  const words = simpleText(search);
  const enough = words.length >= MIN_LETTERS;

  useEffect(() => {
    setSpoken(undefined);
    setError('');
    if (!enough) return;
    let current = true;
    // Not for every letter that is typed.
    const timer = setTimeout(() => {
      searchSpoken(words)
        .then((found) => current && setSpoken(found))
        .catch((cause: Error) => current && setError(cause.message));
    }, WAIT_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [words, enough]);

  if (!enough || !spoken) return { matches: undefined, error };
  const lines = new Map(spoken.map((r) => [r.downloadId, r.lines]));
  const named = (item: Download) =>
    simpleText(`${item.title ?? ''} ${item.channel ?? ''}`).includes(words);
  const matches = downloads
    .filter((d) => d.status === 'done' && (named(d) || lines.has(d.id)))
    .map((item) => ({ item, lines: lines.get(item.id) ?? [] }));
  // Names first: who types a name wants that video.
  const byName = (match: Match) => (named(match.item) ? 0 : 1);
  return { matches: matches.sort((a, b) => byName(a) - byName(b)), error };
}

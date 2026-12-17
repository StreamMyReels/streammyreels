import type { Download } from '@streammyreels/shared';
import { useCallback, useEffect, useState } from 'react';
import { listDownloads } from '../api';

const REFRESH_MS = 2000;

/** Keeps the list of downloads up to date. It is undefined until it arrives. */
export function useDownloads() {
  const [downloads, setDownloads] = useState<Download[]>();
  const [offline, setOffline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setDownloads(await listDownloads());
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  return { downloads, offline, refresh };
}

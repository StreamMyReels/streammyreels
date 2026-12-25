import type {
  Download,
  Settings,
  Subscription,
  VideoList,
} from '@streammyreels/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSettings,
  listDownloads,
  listLists,
  listSubscriptions,
} from '../api';
import type { LibraryData } from './library-data';

const REFRESH_MS = 2000;

/** Keeps everything that the tabs show up to date. */
export function useLibraryData(): LibraryData {
  const [downloads, setDownloads] = useState<Download[]>();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>();
  const [lists, setLists] = useState<VideoList[]>();
  const [settings, setSettings] = useState<Settings>();
  const [offline, setOffline] = useState(false);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const [newDownloads, newSubscriptions, newLists, newSettings] =
        await Promise.all([
          listDownloads(),
          listSubscriptions(),
          listLists(),
          getSettings(),
        ]);
      // A slow answer must not undo a newer one.
      if (turn !== latest.current) return;
      setDownloads(newDownloads);
      setSubscriptions(newSubscriptions);
      setLists(newLists);
      setSettings(newSettings);
      setOffline(false);
    } catch {
      if (turn === latest.current) setOffline(true);
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const loop = async () => {
      await refresh();
      if (!stopped) timer = setTimeout(loop, REFRESH_MS);
    };
    loop();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [refresh]);

  return { downloads, subscriptions, lists, settings, offline, refresh };
}

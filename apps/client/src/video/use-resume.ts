import type { Download } from '@streammyreels/shared';
import { useEventListener } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { markWatched, savePosition } from '../api';

const SAVE_EVERY_SECONDS = 5;

/**
 * Starts where the video was left, or at a given time, and remembers how far
 * it was played. Returns the time that it is at.
 */
export function useResume(
  player: VideoPlayer,
  item: Download,
  startAt?: number,
): number {
  const start = useRef(startAt ?? item.position);
  const saved = useRef(start.current);
  const latest = useRef(start.current);
  const [seconds, setSeconds] = useState(start.current);

  useEffect(() => {
    // Without these marks, playing still works.
    const save = (position: number) => {
      saved.current = position;
      savePosition(item.id, position).catch(() => {});
    };
    markWatched(item.id).catch(() => {});
    if (start.current > 0) player.currentTime = start.current;
    // On the web, play() does nothing until the view is on screen.
    player.play();
    player.timeUpdateEventInterval = 1;
    const timer = setInterval(() => {
      const moved = Math.abs(latest.current - saved.current);
      if (moved >= SAVE_EVERY_SECONDS) save(latest.current);
    }, 1000);
    return () => {
      clearInterval(timer);
      if (latest.current !== saved.current) save(latest.current);
    };
  }, [player, item.id]);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    // Before the video is loaded, the time is 0 on some devices.
    if (currentTime === 0) return;
    const now = Math.floor(currentTime);
    const duration = item.duration ?? (player.duration || null);
    // The last seconds are often only credits: begin again next time.
    const over =
      duration !== null && now >= duration - Math.min(10, duration / 10);
    latest.current = over ? 0 : now;
    setSeconds(now);
  });
  useEventListener(player, 'playToEnd', () => {
    latest.current = 0;
  });
  return seconds;
}

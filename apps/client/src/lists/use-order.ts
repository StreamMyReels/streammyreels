import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  type GestureResponderHandlers,
  PanResponder,
} from 'react-native';

/** Distance from one row to the next. */
export const ROW_HEIGHT = 92;

const moved = (ids: string[], from: number, to: number) => {
  const next = [...ids];
  const [id] = next.splice(from, 1);
  if (id !== undefined) next.splice(to, 0, id);
  return next;
};

/** The order of a list, which the user changes by dragging rows. */
export function useOrder(saved: string[], save: (ids: string[]) => void) {
  const [ids, setIds] = useState(saved);
  const [drag, setDrag] = useState<{ from: number; to: number }>();
  const dragY = useRef(new Animated.Value(0)).current;

  // The server has the last word, except in the middle of a move.
  const key = saved.join();
  const dragging = drag !== undefined;
  useEffect(() => {
    if (!dragging) setIds(key ? key.split(',') : []);
  }, [key, dragging]);

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = moved(ids, from, to);
    setIds(next);
    save(next);
  };

  // A gesture outlives many renders, so its handlers stay the same and look
  // up what is current.
  const latest = useRef({ ids, move });
  latest.current = { ids, move };
  const handles = useRef(new Map<string, GestureResponderHandlers>()).current;

  /** Goes on the handle of a row. */
  const handle = (id: string) => {
    const known = handles.get(id);
    if (known) return known;
    let from = 0;
    const target = (dy: number) => {
      const last = latest.current.ids.length - 1;
      return Math.max(0, Math.min(last, from + Math.round(dy / ROW_HEIGHT)));
    };
    const end = (to: number) => {
      dragY.setValue(0);
      setDrag(undefined);
      latest.current.move(from, to);
    };
    const { panHandlers } = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from = latest.current.ids.indexOf(id);
        setDrag({ from, to: from });
      },
      onPanResponderMove: (_, { dy }) => {
        dragY.setValue(dy);
        setDrag({ from, to: target(dy) });
      },
      onPanResponderRelease: (_, { dy }) => end(target(dy)),
      onPanResponderTerminate: () => end(from),
    });
    handles.set(id, panHandlers);
    return panHandlers;
  };

  /** How many rows a row makes way for the one that is dragged. */
  const shift = (index: number) => {
    if (!drag || index === drag.from) return 0;
    if (index > drag.from && index <= drag.to) return -1;
    if (index < drag.from && index >= drag.to) return 1;
    return 0;
  };

  return { ids, dragged: drag?.from, dragY, handle, shift, move };
}

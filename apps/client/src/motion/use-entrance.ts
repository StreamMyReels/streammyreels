import { useCallback, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useNativeDriver } from './driver';
import { useReducedMotion } from './use-reduced-motion';

const DURATION_MS = 260;

/** Goes from 0 to 1 when the component appears. `leave` goes back first. */
export function useEntrance() {
  const reduced = useReducedMotion();
  const shown = useRef(new Animated.Value(0)).current;
  const go = useCallback(
    (toValue: 0 | 1, done?: () => void) =>
      Animated.timing(shown, {
        toValue,
        duration: reduced ? 0 : DURATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }).start(done),
    [shown, reduced],
  );
  useEffect(() => go(1), [go]);
  const leave = (done: () => void) => go(0, done);
  return { shown, leave };
}

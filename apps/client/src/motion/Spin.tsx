import { type ReactNode, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { useNativeDriver } from './driver';
import { useReducedMotion } from './use-reduced-motion';

/** Turns its content for as long as something is going on. */
export function Spin(props: { on: boolean; children: ReactNode }) {
  const { on, children } = props;
  const reduced = useReducedMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    turn.setValue(0);
    if (!on || reduced) return;
    const spin = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );
    spin.start();
    return () => spin.stop();
  }, [turn, on, reduced]);
  const rotate = turn.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      {children}
    </Animated.View>
  );
}

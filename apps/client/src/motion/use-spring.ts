import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import { useNativeDriver } from './driver';
import { useReducedMotion } from './use-reduced-motion';

/** An animated number that springs to each new value. */
export function useSpring(target: number): Animated.Value {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(target)).current;
  useEffect(() => {
    if (reduced) {
      value.setValue(target);
      return;
    }
    const spring = Animated.spring(value, {
      toValue: target,
      speed: 18,
      bounciness: 7,
      useNativeDriver,
    });
    spring.start();
    return () => spring.stop();
  }, [value, target, reduced]);
  return value;
}

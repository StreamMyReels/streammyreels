import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { useNativeDriver } from './driver';
import type { lanes } from './stream-lanes';

const LENGTH = 11;
const THICKNESS = 2.5;

interface Props {
  lane: (typeof lanes)[number];
  /** Screen pixels per drawing unit. */
  scale: number;
  durationMs: number;
  /** Part of the way that it has already gone, so that dashes are spread. */
  ahead: number;
}

/** A piece of the video on its way: blue at the source, pink at the library. */
export function Dash({ lane, scale, durationMs, ahead }: Props) {
  const { colors } = useTheme();
  const way = useRef(new Animated.Value(ahead)).current;
  useEffect(() => {
    const go = (duration: number) =>
      Animated.timing(way, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver,
      });
    const loop = Animated.loop(go(durationMs));
    const first = go(durationMs * (1 - ahead));
    first.start(({ finished }) => {
      if (!finished) return;
      way.setValue(0);
      loop.start();
    });
    return () => {
      first.stop();
      loop.stop();
    };
  }, [way, durationMs, ahead]);

  const { points } = lane;
  const inputRange = points.map((p) => p.t);
  const along = <T extends number | string>(outputRange: T[]) =>
    way.interpolate({ inputRange, outputRange: outputRange as number[] });
  return (
    <Animated.View
      style={[
        styles.dash,
        {
          width: LENGTH * scale,
          height: THICKNESS * scale,
          borderRadius: THICKNESS * scale,
          backgroundColor: colors.blue,
          opacity: way.interpolate({
            inputRange: [0, 0.06, 0.92, 1],
            outputRange: [0, 1, 1, 0],
          }),
          transform: [
            {
              translateX: along(points.map((p) => (p.x - LENGTH / 2) * scale)),
            },
            {
              translateY: along(
                points.map((p) => (p.y - THICKNESS / 2) * scale),
              ),
            },
            { rotate: along(points.map((p) => p.angle)) },
          ],
        },
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: THICKNESS * scale,
            backgroundColor: colors.accent,
            opacity: way.interpolate({
              inputRange: [0.3, 0.7],
              outputRange: [0, 1],
              extrapolate: 'clamp',
            }),
          },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dash: { position: 'absolute', left: 0, top: 0 },
});

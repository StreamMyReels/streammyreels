import { useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { thumbnailUrl } from '../api';
import { useNativeDriver } from '../motion';

/** The picture of a video, which fades in. Nothing if there is none. */
export function Thumbnail({ id }: { id: string }) {
  const [missing, setMissing] = useState(false);
  const shown = useRef(new Animated.Value(0)).current;
  if (missing) return null;
  const reveal = () =>
    Animated.timing(shown, {
      toValue: 1,
      duration: 500,
      useNativeDriver,
    }).start();
  const scale = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [1.08, 1],
  });
  return (
    <Animated.Image
      source={{ uri: thumbnailUrl(id) }}
      style={[
        StyleSheet.absoluteFill,
        { width: '100%', height: '100%' },
        { opacity: shown, transform: [{ scale }] },
      ]}
      resizeMode="cover"
      alt=""
      onLoad={reveal}
      onError={() => setMissing(true)}
    />
  );
}

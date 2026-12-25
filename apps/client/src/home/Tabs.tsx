import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSpring } from '../motion';
import { fonts, useTheme } from '../theme';
import type { Tab } from './tab';

const tabs: { id: Tab; name: string }[] = [
  { id: 'videos', name: 'Videos' },
  { id: 'following', name: 'Channels' },
  { id: 'lists', name: 'Lists' },
  { id: 'search', name: 'Search' },
];
const PADDING = 4;

interface Props {
  tab: Tab;
  onChange: (tab: Tab) => void;
  /** Number of new videos from what the user follows. */
  news: number;
}

/** The parts of the app. The highlight slides to the one in use. */
export function Tabs({ tab, onChange, news }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const tabWidth = width / tabs.length;
  const index = tabs.findIndex(({ id }) => id === tab);
  const translateX = useSpring(index * tabWidth);
  return (
    <View
      role="tablist"
      style={[
        styles.tabs,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2 * (PADDING + 1))}
    >
      <Animated.View
        style={[
          styles.pill,
          {
            width: tabWidth,
            backgroundColor: colors.raised,
            transform: [{ translateX }],
          },
        ]}
      />
      {tabs.map(({ id, name }) => (
        <Pressable
          key={id}
          role="tab"
          aria-selected={id === tab}
          onPress={() => onChange(id)}
          style={styles.tab}
        >
          <Text
            style={[
              styles.name,
              { color: id === tab ? colors.text : colors.muted },
            ]}
          >
            {name}
          </Text>
          {id === 'following' && news > 0 ? (
            <View
              role="img"
              aria-label="New videos"
              style={[styles.dot, { backgroundColor: colors.accent }]}
            />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    padding: PADDING,
  },
  pill: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  name: { fontSize: 15, fontFamily: fonts.medium },
  dot: { width: 7, height: 7, borderRadius: 4 },
});

import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { Card, Label } from '../ui';
import {
  formatDuration,
  VideoMarks,
  VideoPicture,
  videoName,
  videoNote,
} from '../video';
import type { Match } from './match';

interface Props {
  match: Match;
  index: number;
  playing: boolean;
  /** Without a time, it goes on where it was left. */
  onPlay: (startAt?: number) => void;
}

/** A video with the places where the words are said. */
export function MatchCard({ match, index, playing, onPlay }: Props) {
  const { colors } = useTheme();
  const { item, lines } = match;
  return (
    <Card index={index} active={playing}>
      <View style={styles.row}>
        <View style={styles.picture}>
          <VideoPicture small item={item} onPlay={() => onPlay()} />
        </View>
        <View style={styles.text}>
          <Label kind="name" numberOfLines={2}>
            {videoName(item)}
          </Label>
          <VideoMarks item={item} />
          <Label kind="note" numberOfLines={1}>
            {videoNote(item)}
          </Label>
        </View>
      </View>
      {lines.map((line) => (
        <Pressable
          key={line.start}
          role="button"
          aria-label={`Play from ${formatDuration(line.start)}: ${line.text}`}
          onPress={() => onPlay(line.start)}
          style={({ pressed }) => [
            styles.line,
            { borderColor: colors.border },
            pressed && { backgroundColor: colors.raised },
          ]}
        >
          <Label kind="note" style={[styles.time, { color: colors.blue }]}>
            {formatDuration(line.start)}
          </Label>
          <Label style={styles.text}>{line.text}</Label>
        </Pressable>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 },
  picture: { width: 112, borderRadius: 9, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0, gap: 3 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderTopWidth: 1,
  },
  time: { minWidth: 58 },
});

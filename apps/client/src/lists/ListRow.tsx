import type { Download } from '@streammyreels/shared';
import {
  Animated,
  type GestureResponderHandlers,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSpring } from '../motion';
import { fonts, useTheme } from '../theme';
import { Button, Icon, Label } from '../ui';
import { Thumbnail, videoMarks, videoName, videoNote } from '../video';
import { ROW_HEIGHT } from './use-order';

interface Props {
  item: Download;
  /** Set while the user drags this row. */
  dragY: Animated.Value | undefined;
  /** Rows to move aside, for the one that is dragged. */
  shift: number;
  handle: GestureResponderHandlers;
  playing: boolean;
  onPlay: () => void;
  onUp: (() => void) | undefined;
  onRemove: () => void;
}

export function ListRow(props: Props) {
  const { item, dragY, shift, handle, playing, onPlay, onUp, onRemove } = props;
  const { colors } = useTheme();
  const aside = useSpring(shift * ROW_HEIGHT);
  const name = videoName(item);
  const marks = videoMarks(item).join(', ');
  const narrow = useWindowDimensions().width < 480;
  const done = item.status === 'done';
  return (
    <Animated.View
      style={[
        styles.row,
        {
          backgroundColor: dragY ? colors.raised : colors.surface,
          borderColor: playing ? colors.accent : colors.border,
          transform: [{ translateY: dragY ?? aside }],
        },
        dragY && styles.dragged,
      ]}
    >
      <View {...handle} style={[styles.handle, narrow && styles.narrowHandle]}>
        <Icon name="grip" color={colors.muted} />
      </View>
      <Pressable
        role="button"
        aria-label={`Play ${name}`}
        disabled={!done}
        onPress={onPlay}
        style={[
          styles.picture,
          narrow && styles.narrowPicture,
          { backgroundColor: colors.raised },
        ]}
      >
        {done ? <Thumbnail id={item.id} /> : null}
        {done ? null : (
          <Label kind="note">
            {item.status === 'failed' ? 'Failed' : `${item.progress}%`}
          </Label>
        )}
      </Pressable>
      <View style={styles.text}>
        <Label kind="name" numberOfLines={2}>
          {name}
        </Label>
        {marks ? (
          <Label numberOfLines={1} style={styles.marks}>
            {marks}
          </Label>
        ) : (
          <Label kind="note" numberOfLines={1}>
            {videoNote(item)}
          </Label>
        )}
      </View>
      {onUp ? (
        <Button
          icon="up"
          label="Move up"
          describe={`Move ${name} up`}
          onPress={onUp}
        />
      ) : null}
      <Button
        icon="close"
        label="Take out"
        describe={`Take ${name} out of the list`}
        onPress={onRemove}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: ROW_HEIGHT - 10,
    marginBottom: 10,
    paddingRight: 6,
    borderWidth: 1,
    borderRadius: 14,
  },
  dragged: { zIndex: 1, boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35)' },
  handle: {
    width: 40,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
    cursor: 'grab' as 'pointer',
    touchAction: 'none',
  } as object,
  picture: {
    width: 102,
    height: 58,
    borderRadius: 9,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  narrowHandle: { width: 28 },
  narrowPicture: { width: 72, height: 41 },
  marks: { fontSize: 13, lineHeight: 19, fontFamily: fonts.bold },
  text: { flex: 1, minWidth: 0, paddingLeft: 8 },
});

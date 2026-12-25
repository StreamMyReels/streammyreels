import { StyleSheet, View } from 'react-native';
import { Card, Label } from '../ui';
import { VideoMarks, VideoPicture, videoName } from '../video';
import { VideoActions } from './VideoActions';
import { VideoNote } from './VideoNote';
import type { VideoProps } from './video-props';

/** A video on one line, to go through many of them quickly. */
export function VideoRow(props: VideoProps) {
  const { item, index, playing, onPlay } = props;
  return (
    <Card index={index} active={playing}>
      <View style={styles.row}>
        <View style={styles.picture}>
          <VideoPicture small item={item} onPlay={onPlay} />
        </View>
        <View style={styles.text}>
          <Label kind="name" numberOfLines={2}>
            {videoName(item)}
          </Label>
          <VideoMarks item={item} />
          <VideoNote item={item} />
        </View>
        <VideoActions {...props} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 },
  picture: { width: 112, borderRadius: 9, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0, gap: 3 },
});

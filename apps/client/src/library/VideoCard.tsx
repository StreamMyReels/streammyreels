import { StyleSheet, View } from 'react-native';
import { Card, Label } from '../ui';
import { VideoMarks, VideoPicture, videoName } from '../video';
import { VideoActions } from './VideoActions';
import { VideoNote } from './VideoNote';
import type { VideoProps } from './video-props';

export function VideoCard(props: VideoProps) {
  const { item, index, playing, onPlay } = props;
  return (
    <Card index={index} active={playing}>
      <VideoPicture item={item} onPlay={onPlay} />
      <View style={styles.body}>
        <Label kind="name" numberOfLines={2}>
          {videoName(item)}
        </Label>
        <VideoMarks item={item} />
        <View style={styles.row}>
          <View style={styles.note}>
            <VideoNote item={item} />
          </View>
          <VideoActions {...props} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 6,
    paddingTop: 13,
    paddingBottom: 4,
    paddingLeft: 15,
    paddingRight: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  note: { flex: 1, minWidth: 0 },
});

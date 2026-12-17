import type { Download, VideoList } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Label } from '../ui';
import { VideoMarks, VideoPicture, videoName, videoNote } from '../video';
import { ListPicker } from './ListPicker';

interface Props {
  item: Download;
  index: number;
  lists: VideoList[];
  playing: boolean;
  onPlay: () => void;
  onRemove: () => void;
  onChanged: () => Promise<void>;
}

export function VideoCard(props: Props) {
  const { item, index, lists, playing, onPlay, onRemove, onChanged } = props;
  const [open, setOpen] = useState<'remove' | 'lists'>();
  const name = videoName(item);
  const toggle = (part: 'remove' | 'lists') =>
    setOpen(open === part ? undefined : part);
  return (
    <Card index={index} active={playing}>
      <VideoPicture item={item} onPlay={onPlay} />
      <View style={styles.body}>
        <Label kind="name" numberOfLines={2}>
          {name}
        </Label>
        <VideoMarks item={item} />
        <View style={styles.row}>
          <View style={styles.note}>
            {item.error ? (
              <Label tone="danger" numberOfLines={4}>
                {item.error}
              </Label>
            ) : (
              <Label kind="note" numberOfLines={1}>
                {videoNote(item)}
              </Label>
            )}
          </View>
          <Button
            icon="addToList"
            label="Add to list"
            describe={`Add ${name} to a list`}
            pressed={open === 'lists'}
            onPress={() => toggle('lists')}
          />
          <Button
            icon="bin"
            label="Remove"
            describe={`Remove ${name}`}
            onPress={() => toggle('remove')}
          />
        </View>
      </View>
      {open === 'lists' ? (
        <ListPicker videoId={item.id} lists={lists} onChanged={onChanged} />
      ) : null}
      {open === 'remove' ? (
        <View style={styles.confirm}>
          <Button label="Keep" onPress={() => setOpen(undefined)} />
          <Button
            kind="danger"
            label="Remove"
            describe={`Remove ${name} for good`}
            onPress={onRemove}
          />
        </View>
      ) : null}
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
  confirm: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
});

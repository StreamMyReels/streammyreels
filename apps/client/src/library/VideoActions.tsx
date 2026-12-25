import type { Download } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, ConfirmSheet, Label, Sheet } from '../ui';
import { videoName } from '../video';
import { ListPicker } from './ListPicker';
import type { VideoProps } from './video-props';

/** The buttons of a video, and what they open. */
export function VideoActions(props: VideoProps) {
  const { item, lists, onDownload, onRemove, onChanged } = props;
  const [open, setOpen] = useState<'remove' | 'lists'>();
  const close = () => setOpen(undefined);
  const name = videoName(item);
  if (item.status === 'ignored' && onDownload) {
    return (
      <Button
        kind="outline"
        label="Download"
        describe={`Download ${name}`}
        onPress={onDownload}
      />
    );
  }
  return (
    <View style={styles.actions}>
      <Button
        icon="addToList"
        label="Add to list"
        describe={`Add ${name} to a list`}
        onPress={() => setOpen('lists')}
      />
      <Button
        icon="bin"
        label="Remove"
        describe={`Remove ${name}`}
        onPress={() => setOpen('remove')}
      />
      {open === 'lists' ? (
        <Sheet title="Add to a list" onClose={close}>
          <Label tone="muted">{name}</Label>
          <ListPicker videoId={item.id} lists={lists} onChanged={onChanged} />
        </Sheet>
      ) : null}
      {open === 'remove' ? (
        <ConfirmSheet
          title="Remove this video?"
          text={whatHappens(item)}
          action="Remove"
          onConfirm={() => {
            close();
            onRemove();
          }}
          onClose={close}
        />
      ) : null}
    </View>
  );
}

function whatHappens(item: Download): string {
  const name = videoName(item);
  // A channel or playlist goes on listing its videos, but not old versions.
  return item.subscriptionId && item.version === null
    ? `${name} is deleted from your disk. It stays listed as ignored, until you choose to download it.`
    : `${name} is deleted from your disk. This cannot be undone.`;
}

const styles = StyleSheet.create({ actions: { flexDirection: 'row' } });

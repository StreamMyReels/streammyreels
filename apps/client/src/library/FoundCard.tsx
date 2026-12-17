import type { Lookup } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDownloads, follow } from '../api';
import { KeepPicker } from '../following';
import { AlertText, Button, Card, Label, useAction } from '../ui';
import { ChooseVideos } from './ChooseVideos';

const CHANNEL_KEEP = 10;

interface Props {
  found: Lookup;
  onClose: () => void;
  onAdded: () => Promise<void>;
  onFollowed: () => Promise<void>;
}

/** Asks what to do with a channel or playlist. */
export function FoundCard({ found, onClose, onAdded, onFollowed }: Props) {
  const { url, kind, title, videos } = found;
  const [keep, setKeep] = useState(kind === 'channel' ? CHANNEL_KEEP : null);
  const [choosing, setChoosing] = useState(false);
  const { busy, error, run } = useAction();
  const download = (chosen: Lookup['videos']) =>
    run(async () => {
      await addDownloads({ videos: chosen });
      await onAdded();
    });
  const start = () =>
    run(async () => {
      if (kind === 'video') return;
      await follow({ url, kind, title, keep });
      await onFollowed();
    });
  const count = `${videos.length} ${videos.length === 1 ? 'video' : 'videos'}`;

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.title}>
            <Label kind="section">{title}</Label>
            <Label kind="note">
              {kind === 'channel' ? 'Channel' : 'Playlist'}, {count}
            </Label>
          </View>
          <Button icon="close" label="Close" onPress={onClose} />
        </View>
        {choosing ? (
          <ChooseVideos videos={videos} busy={busy} onDownload={download} />
        ) : (
          <>
            {kind === 'channel' ? (
              <KeepPicker keep={keep} onChange={setKeep} />
            ) : null}
            <Label tone="muted">
              {keep === null
                ? 'Following downloads all videos, and new ones when they come out.'
                : `Following downloads the newest ${keep}, and new ones when they come out.`}
            </Label>
            <View style={styles.actions}>
              <Button
                kind="primary"
                label={`Follow this ${kind}`}
                disabled={busy}
                onPress={start}
              />
              {videos.length > 0 ? (
                <>
                  <Button
                    kind="outline"
                    label="Choose videos"
                    onPress={() => setChoosing(true)}
                  />
                  <Button
                    kind="outline"
                    label={`Download all ${videos.length}`}
                    disabled={busy}
                    onPress={() => download(videos)}
                  />
                </>
              ) : null}
            </View>
          </>
        )}
        <AlertText text={error} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { padding: 18, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, gap: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

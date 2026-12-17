import type { Lookup } from '@streammyreels/shared';
import { StyleSheet, View } from 'react-native';
import { addDownloads } from '../api';
import { ChooseVideos } from '../choose';
import { FollowOffer } from '../following';
import { useTheme } from '../theme';
import { AlertText, Button, Card, Label, useAction } from '../ui';

interface Props {
  found: Lookup;
  onClose: () => void;
  onAdded: () => Promise<void>;
  onFollowed: () => Promise<void>;
}

/** Shows what a link holds: choose videos, or follow it. */
export function FoundCard({ found, onClose, onAdded, onFollowed }: Props) {
  const { url, kind, title, videos } = found;
  const { colors } = useTheme();
  const { busy, error, run } = useAction();
  const download = (links: string[]) =>
    run(async () => {
      const chosen = new Set(links);
      await addDownloads({ videos: videos.filter((v) => chosen.has(v.url)) });
      await onAdded();
    });
  const count = `${videos.length} ${videos.length === 1 ? 'video' : 'videos'}`;

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.title}>
            <Label kind="section">{title}</Label>
            <Label kind="note">
              {
                { video: 'Video', channel: 'Channel', playlist: 'Playlist' }[
                  kind
                ]
              }
              {kind === 'video' ? '' : `, ${count}`}
            </Label>
          </View>
          <Button icon="close" label="Close" onPress={onClose} />
        </View>
        {videos.length > 0 ? (
          <ChooseVideos
            videos={videos.map((v) => ({ ...v, key: v.url }))}
            action="Download"
            busy={busy}
            onChoose={download}
          />
        ) : null}
        {kind === 'video' ? null : (
          <View style={[styles.follow, { borderColor: colors.border }]}>
            <FollowOffer
              url={url}
              kind={kind}
              title={title}
              onFollowed={onFollowed}
            />
          </View>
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
  follow: { borderTopWidth: 1, paddingTop: 14 },
});

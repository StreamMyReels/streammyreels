import {
  type CreateSubscription,
  createDownloadSchema,
} from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { lookUp } from '../api';
import { AlertText, Button, Card, Field, Label, useAction } from '../ui';
import { FollowOffer } from './FollowOffer';

type Found = Pick<CreateSubscription, 'url' | 'kind' | 'title'> & {
  count: number;
};

/** Takes the link to a channel or playlist, to follow it. */
export function FollowForm({
  onFollowed,
}: {
  onFollowed: () => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Found>();
  const { busy, error, run, setError } = useAction();

  const find = () => {
    const body = createDownloadSchema.safeParse({ url: text.trim() });
    if (!body.success) {
      setError('Enter a link that starts with http:// or https://');
      return;
    }
    run(async () => {
      setFound(undefined);
      const { url } = body.data;
      const { kind, videos, ...rest } = await lookUp({ url, wholeList: true });
      if (kind === 'video') {
        throw new Error(
          'This link leads to a single video. Use the link to its channel or playlist.',
        );
      }
      setFound({
        url: rest.url,
        title: rest.title,
        kind,
        count: videos.length,
      });
      setText('');
    });
  };

  return (
    <View style={styles.form}>
      <Field
        label="Link to follow"
        invalid={!!error}
        value={text}
        onChangeText={setText}
        onSubmitEditing={find}
        placeholder="Paste a link to a channel or playlist"
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
      >
        <Button kind="primary" label="Find" onPress={find} disabled={busy} />
      </Field>
      {busy ? (
        <Label tone="muted" aria-live="polite">
          Looking at the link… A big channel can take half a minute.
        </Label>
      ) : null}
      <AlertText text={error} />
      {found ? (
        <Card key={found.url}>
          <View style={styles.found}>
            <View style={styles.top}>
              <View style={styles.title}>
                <Label kind="section">{found.title}</Label>
                <Label kind="note">
                  {found.kind === 'channel' ? 'Channel' : 'Playlist'},{' '}
                  {found.count} {found.count === 1 ? 'video' : 'videos'}
                </Label>
              </View>
              <Button
                icon="close"
                label="Close"
                onPress={() => setFound(undefined)}
              />
            </View>
            <FollowOffer
              url={found.url}
              kind={found.kind}
              title={found.title}
              primary
              onFollowed={async () => {
                setFound(undefined);
                await onFollowed();
              }}
            />
          </View>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  found: { padding: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, gap: 3 },
});

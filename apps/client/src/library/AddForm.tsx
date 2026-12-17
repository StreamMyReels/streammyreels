import { createDownloadSchema, type Lookup } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDownload, lookUp } from '../api';
import { AlertText, Button, Field, Label, useAction } from '../ui';
import { FoundCard } from './FoundCard';
import { isVideoLink } from './is-video-link';

interface Props {
  onAdded: () => Promise<void>;
  onFollowed: () => void;
}

/** Takes any link, and asks what to do with a channel or playlist. */
export function AddForm({ onAdded, onFollowed }: Props) {
  const [text, setText] = useState('');
  const [found, setFound] = useState<Lookup>();
  const { busy, error, run, setError } = useAction();

  const add = () => {
    const body = createDownloadSchema.safeParse({ url: text.trim() });
    if (!body.success) {
      setError('Enter a link that starts with http:// or https://');
      return;
    }
    const { url } = body.data;
    run(async () => {
      setFound(undefined);
      const lookup = isVideoLink(url) ? undefined : await lookUp(url);
      if (lookup && lookup.kind !== 'video') {
        setFound(lookup);
      } else {
        await addDownload({ url });
        await onAdded();
      }
      setText('');
    });
  };
  const finish = async () => {
    setFound(undefined);
    await onAdded();
  };

  return (
    <View style={styles.form}>
      <Field
        label="Link"
        invalid={!!error}
        value={text}
        onChangeText={setText}
        onSubmitEditing={add}
        placeholder="Paste a link to a video, playlist or channel"
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
      >
        <Button kind="primary" label="Download" onPress={add} disabled={busy} />
      </Field>
      {busy ? (
        <Label tone="muted" aria-live="polite">
          Looking at the link… A big channel can take half a minute.
        </Label>
      ) : null}
      <AlertText text={error} />
      {found ? (
        <FoundCard
          key={found.url}
          found={found}
          onClose={() => setFound(undefined)}
          onAdded={finish}
          onFollowed={async () => {
            await finish();
            onFollowed();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 10 } });

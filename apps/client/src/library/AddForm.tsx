import { createDownloadSchema, type Lookup } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addDownload, addSubscription, lookUp } from '../api';
import { AlertText, Button, Field, Label, useAction, usePage } from '../ui';
import { FoundCard } from './FoundCard';
import { isVideoLink } from './is-video-link';

/** Downloading more than this at once needs a second look. */
const MANY = 50;

interface Props {
  onAdded: () => Promise<void>;
  /** Runs when the link of a channel or playlist was added. */
  onSourceAdded: () => void;
}

/** Takes any link, to download it directly or to look inside first. */
export function AddForm({ onAdded, onSourceAdded }: Props) {
  const { narrow } = usePage();
  const [text, setText] = useState('');
  const [found, setFound] = useState<Lookup>();
  const { busy, error, run, setError } = useAction();

  /** Runs `work` with the link, if it is one. */
  const withLink = (work: (url: string) => Promise<void>) => {
    const body = createDownloadSchema.safeParse({ url: text.trim() });
    if (!body.success) {
      setError('Enter a link that starts with http:// or https://');
      return;
    }
    run(async () => {
      setFound(undefined);
      await work(body.data.url);
      setText('');
    });
  };
  const inspect = () =>
    withLink(async (url) => setFound(await lookUp({ url, wholeList: true })));
  const download = () =>
    withLink(async (url) => {
      const lookup = isVideoLink(url) ? undefined : await lookUp({ url });
      if (!lookup || lookup.kind === 'video') {
        await addDownload({ url });
      } else if (lookup.videos.length > MANY || lookup.videos.length === 0) {
        setFound(lookup);
        return;
      } else {
        const { kind, title, videos } = lookup;
        const source = { url: lookup.url, kind, title, keep: null };
        await addSubscription({ ...source, chosen: videos });
        onSourceAdded();
      }
      await onAdded();
    });

  return (
    <View style={styles.form}>
      <Field
        label="Link"
        invalid={!!error}
        value={text}
        onChangeText={setText}
        onSubmitEditing={download}
        placeholder="Paste a link to a video, playlist or channel"
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
      >
        <Button
          label="Inspect"
          describe="Inspect: see what the link holds, and choose"
          {...(narrow && { icon: 'search' })}
          onPress={inspect}
          disabled={busy}
        />
        <Button
          kind="primary"
          label="Download"
          onPress={download}
          disabled={busy}
        />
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
          onAdded={async () => {
            setFound(undefined);
            if (found.kind !== 'video') onSourceAdded();
            await onAdded();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 10 } });

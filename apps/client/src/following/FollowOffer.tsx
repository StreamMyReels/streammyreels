import type { CreateSubscription } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addSubscription } from '../api';
import { AlertText, Button, Label, useAction } from '../ui';
import { KeepPicker } from './KeepPicker';

const CHANNEL_KEEP = 10;

interface Props extends Pick<CreateSubscription, 'url' | 'kind' | 'title'> {
  /** Whether this is the main thing to do here. */
  primary?: boolean;
  onFollowed: () => Promise<void>;
}

/** Says what following a channel or playlist does, and starts it. */
export function FollowOffer({ primary, onFollowed, ...source }: Props) {
  const { kind } = source;
  const [keep, setKeep] = useState(kind === 'channel' ? CHANNEL_KEEP : null);
  const { busy, error, run } = useAction();
  const start = () =>
    run(async () => {
      await addSubscription({ ...source, keep });
      await onFollowed();
    });
  return (
    <View style={styles.offer}>
      {kind === 'channel' ? (
        <KeepPicker keep={keep} onChange={setKeep} />
      ) : null}
      <Label tone="muted">
        {keep === null
          ? 'Following downloads all videos, and new ones when they come out.'
          : `Following keeps the newest ${keep}: it downloads new ones when they come out, and removes older ones.`}
      </Label>
      <View style={styles.actions}>
        <Button
          kind={primary ? 'primary' : 'outline'}
          label={`Follow this ${kind}`}
          disabled={busy}
          onPress={start}
        />
      </View>
      <AlertText text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { gap: 14 },
  actions: { flexDirection: 'row' },
});

import type { Download, Subscription } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { unfollow, updateSubscription } from '../api';
import { Rise } from '../motion';
import { fonts, useTheme } from '../theme';
import { AlertText, Button, Card, Label, Pill, useAction } from '../ui';
import { Thumbnail } from '../video';
import { KeepPicker } from './KeepPicker';
import { ProgressBar } from './ProgressBar';

interface Props {
  item: Subscription;
  index: number;
  /** One of its videos, for the picture. */
  cover: Download | undefined;
  onShow: () => void;
  onChanged: () => Promise<void>;
}

export function SubscriptionCard(props: Props) {
  const { item, index, cover, onShow, onChanged } = props;
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const { busy, error, run } = useAction();
  const change = (action: () => Promise<unknown>) =>
    run(async () => {
      await action();
      await onChanged();
    });
  const { downloaded, videos, unwatched, checkedAt } = item;
  const state =
    !checkedAt && videos === 0
      ? 'Looking for videos…'
      : `${downloaded} of ${videos} downloaded`;
  return (
    <Card index={index}>
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.picture, { backgroundColor: colors.raised }]}>
            <Text style={[styles.letter, { color: colors.blue }]}>
              {[...item.title][0]?.toUpperCase()}
            </Text>
            {cover ? <Thumbnail id={cover.id} /> : null}
          </View>
          <Label kind="name" numberOfLines={2} style={styles.name}>
            {item.title}
          </Label>
          {unwatched > 0 ? (
            <Rise key={unwatched}>
              <Pill tone="news" text={`${unwatched} new`} />
            </Rise>
          ) : null}
        </View>
        <Label kind="note">{state}</Label>
        <ProgressBar part={videos > 0 ? downloaded / videos : 0} />
        <AlertText text={error || (item.error ?? '')} />
        {editing ? (
          <Rise style={styles.edit}>
            <KeepPicker
              keep={item.keep}
              onChange={(keep) =>
                change(() => updateSubscription(item.id, { keep }))
              }
            />
            <Label tone="muted">
              Older videos are removed, unless they are in a list or deleted at
              the source. If you unfollow, all videos stay.
            </Label>
            <View style={styles.actions}>
              <Button
                kind="danger"
                label="Unfollow"
                describe={`Unfollow ${item.title}`}
                disabled={busy}
                onPress={() => change(() => unfollow(item.id))}
              />
              <Button
                kind="outline"
                label="Close"
                onPress={() => setEditing(false)}
              />
            </View>
          </Rise>
        ) : (
          <View style={styles.actions}>
            <Button
              label={item.keep === null ? 'Keeps all' : `Keeps ${item.keep}`}
              describe={`Change how ${item.title} is followed`}
              onPress={() => setEditing(true)}
            />
            <Button
              kind="outline"
              label="Show videos"
              describe={`Show videos of ${item.title}`}
              onPress={onShow}
            />
          </View>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  picture: {
    width: 52,
    height: 52,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: 22, fontFamily: fonts.heading },
  name: { flex: 1, minWidth: 0 },
  edit: { gap: 10 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
});

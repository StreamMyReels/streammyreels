import type { Subscription, UpdateSubscription } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { removeSubscription, updateSubscription } from '../api';
import {
  AlertText,
  Button,
  Choices,
  ConfirmSheet,
  Sheet,
  useAction,
} from '../ui';
import { KeepPicker } from './KeepPicker';

interface Props {
  item: Subscription;
  onChanged: () => Promise<void>;
}

const states = [
  { value: true, name: 'On' },
  { value: false, name: 'Paused' },
];

/** Pauses, changes or deletes a channel or playlist. */
export function SourceActions({ item, onChanged }: Props) {
  const { id, title, kind, paused, followed, keep } = item;
  const [open, setOpen] = useState<'options' | 'delete'>();
  /** A smaller number to keep, until the user is sure. */
  const [fewer, setFewer] = useState<number>();
  const { busy, error, run } = useAction();
  const close = () => setOpen(undefined);
  const change = (changes: UpdateSubscription) =>
    run(async () => {
      await updateSubscription(id, changes);
      await onChanged();
    });
  const changeKeep = (number: number | null) => {
    if (number !== null && (keep === null || number < keep)) setFewer(number);
    else change({ keep: number });
  };
  return (
    <View style={styles.actions}>
      <Button
        icon={paused ? 'play' : 'pause'}
        label={paused ? 'Resume downloads' : 'Pause downloads'}
        describe={`${paused ? 'Resume' : 'Pause'} downloads of ${title}`}
        disabled={busy}
        onPress={() => change({ paused: !paused })}
      />
      <Button
        icon="settings"
        label="Options"
        describe={`Options of ${title}`}
        onPress={() => setOpen('options')}
      />
      <Button
        icon="bin"
        label="Delete"
        describe={`Delete ${title}`}
        onPress={() => setOpen('delete')}
      />
      {open === 'options' && fewer === undefined ? (
        <Sheet title={title} onClose={close}>
          <Choices
            label="Downloads"
            value={!paused}
            options={states}
            hint="While paused, waiting videos stay waiting. One that runs now still finishes."
            onChange={(on) => change({ paused: !on })}
          />
          <Choices
            label="Updates"
            value={followed}
            options={states}
            hint="Updates bring new videos, and new versions of those that changed."
            onChange={(on) => change({ followed: on })}
          />
          {followed ? <KeepPicker keep={keep} onChange={changeKeep} /> : null}
          <AlertText text={error} />
        </Sheet>
      ) : null}
      {fewer !== undefined ? (
        <ConfirmSheet
          title="Delete older videos?"
          text={`Only the newest ${fewer} of ${title} stay, and those that you put in a list, chose yourself, or that no longer exist at the source. The next check deletes the others.`}
          action="Delete older"
          busy={busy}
          error={error}
          onConfirm={() =>
            run(async () => {
              await updateSubscription(id, { keep: fewer });
              setFewer(undefined);
              await onChanged();
            })
          }
          onClose={() => setFewer(undefined)}
        />
      ) : null}
      {open === 'delete' ? (
        <ConfirmSheet
          title={`Delete this ${kind}?`}
          text={`${title} is deleted with all its videos and their versions, also those in your lists and those that no longer exist at the source. This cannot be undone.`}
          action="Delete"
          busy={busy}
          error={error}
          onConfirm={() =>
            run(async () => {
              await removeSubscription(id);
              close();
              await onChanged();
            })
          }
          onClose={close}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ actions: { flexDirection: 'row' } });

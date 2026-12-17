import type { Download, VideoList } from '@streammyreels/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { removeList, updateList } from '../api';
import {
  AlertText,
  Button,
  ConfirmSheet,
  Empty,
  Label,
  Sheet,
  useAction,
} from '../ui';
import { Player } from '../video';
import { AddVideos } from './AddVideos';
import { ListRow } from './ListRow';
import { NameForm } from './NameForm';
import { useOrder } from './use-order';

interface Props {
  list: VideoList;
  downloads: Download[];
  onChanged: () => Promise<void>;
}

/** One list: play it, put it in order, rename or delete it. */
export function ListView({ list, downloads, onChanged }: Props) {
  const [playing, setPlaying] = useState<string>();
  // Another version of that video, which is not in the list itself.
  const [version, setVersion] = useState<string>();
  const [open, setOpen] = useState<'rename' | 'remove' | 'add'>();
  const { busy, error, run } = useAction();
  const close = () => setOpen(undefined);
  const change = (action: () => Promise<unknown>) =>
    run(async () => {
      await action().finally(onChanged);
      setOpen(undefined);
    });
  const save = (downloadIds: string[]) =>
    change(() => updateList(list.id, { downloadIds }));
  const order = useOrder(list.downloadIds, save);

  const videos = new Map(downloads.map((d) => [d.id, d]));
  const ready = order.ids.filter((id) => videos.get(id)?.status === 'done');
  const shown = version ?? playing;
  const current = shown ? videos.get(shown) : undefined;
  const play = (id: string | undefined) => {
    setPlaying(id);
    setVersion(undefined);
  };
  const playNext = () => play(ready[ready.indexOf(playing ?? '') + 1]);

  return (
    <View style={styles.view}>
      <View style={styles.top}>
        <Label kind="section" style={styles.name}>
          {list.name}
        </Label>
        <Button
          icon="pen"
          label="Rename"
          describe={`Rename ${list.name}`}
          onPress={() => setOpen('rename')}
        />
        <Button
          icon="bin"
          label="Delete"
          describe={`Delete ${list.name}`}
          onPress={() => setOpen('remove')}
        />
        <Button
          kind="outline"
          label="Add videos"
          onPress={() => setOpen('add')}
        />
        <Button
          kind="primary"
          label="Play all"
          disabled={ready.length === 0}
          onPress={() => play(ready[0])}
        />
      </View>
      {open === 'rename' ? (
        <Sheet title="Rename this list" onClose={close}>
          <NameForm
            initial={list.name}
            action="Save"
            busy={busy}
            onSubmit={(name) => change(() => updateList(list.id, { name }))}
          />
          <AlertText text={error} />
        </Sheet>
      ) : null}
      {open === 'remove' ? (
        <ConfirmSheet
          title={`Delete ${list.name}?`}
          text="Its videos stay in your library."
          action="Delete"
          busy={busy}
          error={error}
          onConfirm={() => change(() => removeList(list.id))}
          onClose={close}
        />
      ) : null}
      {open === 'add' ? (
        <AddVideos
          list={list}
          downloads={downloads}
          busy={busy}
          error={error}
          onAdd={(ids) => save([...order.ids, ...ids])}
          onClose={close}
        />
      ) : null}
      <AlertText text={open ? '' : error} />
      {current ? (
        <Player
          key={current.id}
          item={current}
          downloads={downloads}
          onVersion={(other) => setVersion(other.id)}
          onClose={() => play(undefined)}
          onEnd={playNext}
        />
      ) : null}
      {order.ids.length === 0 ? (
        <Empty
          title="Nothing here yet"
          hint="Select Add videos above. The list button on a video in the Videos tab does the same."
        />
      ) : null}
      <View>
        {order.ids.map((id, index) => {
          const item = videos.get(id);
          if (!item) return null;
          return (
            <ListRow
              key={id}
              item={item}
              dragY={order.dragged === index ? order.dragY : undefined}
              shift={order.shift(index)}
              handle={order.handle(id)}
              playing={id === playing}
              onPlay={() => play(id)}
              onUp={index > 0 ? () => order.move(index, index - 1) : undefined}
              onRemove={() => save(order.ids.filter((other) => other !== id))}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  view: { flex: 1, minWidth: 0, gap: 14 },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  name: { flex: 1, minWidth: 140 },
});

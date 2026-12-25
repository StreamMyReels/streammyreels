import type { Download } from '@streammyreels/shared';
import { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { LibraryData } from '../state';
import { AlertText, Empty, Field, Label, usePage } from '../ui';
import { Player } from '../video';
import { MatchCard } from './MatchCard';
import type { Match } from './match';
import { useMatches } from './use-matches';

/** Finds videos by their name, and by what is said in them. */
export function Search({ data }: { data: LibraryData }) {
  const { padding } = usePage();
  const list = useRef<FlatList<Match>>(null);
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState<{
    item: Download;
    startAt?: number | undefined;
    /** Tells apart two places in the same video. */
    turn: number;
  }>();
  const { downloads = [] } = data;
  const { matches, error } = useMatches(downloads, search);
  const play = (item: Download, startAt?: number) => {
    setPlaying({ item, startAt, turn: (playing?.turn ?? 0) + 1 });
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };

  return (
    <FlatList
      ref={list}
      data={matches ?? []}
      extraData={playing}
      keyExtractor={({ item }) => item.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding, gap: 10 }}
      ListHeaderComponent={
        <View style={styles.intro}>
          <Label kind="title">Search</Label>
          <Field
            label="Search"
            placeholder="A name, or words that are said in a video"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoFocus
          />
          <AlertText text={error} />
          {playing ? (
            <Player
              key={playing.turn}
              item={playing.item}
              downloads={downloads}
              startAt={playing.startAt}
              onVersion={(item) => play(item)}
              onClose={() => setPlaying(undefined)}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        matches ? (
          <Empty
            title="Nothing found"
            hint="Only videos with a transcript can be found by what is said in them."
          />
        ) : undefined
      }
      renderItem={({ item: match, index }) => (
        <MatchCard
          match={match}
          index={index}
          playing={match.item.id === playing?.item.id}
          onPlay={(startAt) => play(match.item, startAt)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  intro: { gap: 18, paddingBottom: 6 },
});

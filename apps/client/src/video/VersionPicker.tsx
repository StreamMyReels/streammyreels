import type { Download } from '@streammyreels/shared';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui';

interface Props {
  item: Download;
  versions: Download[];
  onPlay: (version: Download) => void;
}

/** Switches the player to another version of the same video. */
export function VersionPicker({ item, versions, onPlay }: Props) {
  if (versions.length < 2) return null;
  return (
    <View role="group" aria-label="Versions" style={styles.picker}>
      {versions.map((other) => (
        <Button
          key={other.id}
          label={other.version ? `Version ${other.version}` : 'Latest'}
          pressed={other.id === item.id}
          onPress={() => onPlay(other)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
});

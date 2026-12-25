import type { Download, Subscription } from '@streammyreels/shared';
import { StyleSheet, Text, View } from 'react-native';
import { Rise } from '../motion';
import { fonts, useTheme } from '../theme';
import { AlertText, Card, Label, Pill } from '../ui';
import { Thumbnail } from '../video';
import { ProgressBar } from './ProgressBar';
import { SourceActions } from './SourceActions';
import { SourceState } from './SourceState';

interface Props {
  item: Subscription;
  index: number;
  /** One of its videos, for the picture. */
  cover: Download | undefined;
  onOpen: () => void;
  onChanged: () => Promise<void>;
}

export function SubscriptionCard(props: Props) {
  const { item, index, cover, onOpen, onChanged } = props;
  const { colors } = useTheme();
  const { downloaded, videos, unwatched } = item;
  return (
    <Card index={index} onPress={onOpen} describe={`Open ${item.title}`}>
      <View style={styles.body} pointerEvents="box-none">
        <View style={styles.info} pointerEvents="none">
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
          <SourceState item={item} />
          <ProgressBar part={videos > 0 ? downloaded / videos : 0} />
          <AlertText text={item.error ?? ''} />
        </View>
        <View style={styles.actions} pointerEvents="box-none">
          <SourceActions item={item} onChanged={onChanged} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  info: { gap: 12 },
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
  actions: { flexDirection: 'row' },
});

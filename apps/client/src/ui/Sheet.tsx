import type { ReactNode } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useEntrance } from '../motion';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Label } from './Label';
import { usePage } from './use-page';

interface Props {
  title: string;
  children: ReactNode;
  /** Runs when the card is gone. */
  onClose: () => void;
}

/**
 * A card above the app: in the middle of a wide screen, and up from the
 * bottom on a phone.
 */
export function Sheet({ title, children, onClose }: Props) {
  const { colors } = useTheme();
  const { narrow, height } = usePage();
  const { shown, leave } = useEntrance();
  const close = () => leave(onClose);
  const translateY = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [narrow ? height : 24, 0],
  });
  const scale = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [narrow ? 1 : 0.96, 1],
  });
  return (
    <Modal transparent visible animationType="none" onRequestClose={close}>
      <View style={[styles.page, narrow ? styles.low : styles.middle]}>
        <Animated.View style={[styles.shade, { opacity: shown }]}>
          <Pressable
            // The close button does the same for keyboards and screen readers.
            accessible={false}
            tabIndex={-1}
            style={styles.fill}
            onPress={close}
          />
        </Animated.View>
        <Animated.View
          aria-label={title}
          style={[
            styles.card,
            narrow ? styles.sheet : styles.dialog,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              maxHeight: height * 0.85,
              opacity: narrow ? 1 : shown,
              transform: [{ translateY }, { scale }],
            },
          ]}
        >
          <View style={styles.top}>
            <Label kind="section">{title}</Label>
            <Button icon="close" label={`Close ${title}`} onPress={close} />
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center' },
  middle: { justifyContent: 'center', padding: 24 },
  low: { justifyContent: 'flex-end' },
  shade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8, 6, 20, 0.6)',
  },
  fill: { flex: 1, cursor: 'auto' },
  card: { width: '100%', borderWidth: 1 },
  dialog: { maxWidth: 520, borderRadius: 20 },
  sheet: {
    borderBottomWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    // Room for the phone's home bar.
    paddingBottom: Platform.OS === 'web' ? 0 : 20,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 22,
    paddingRight: 12,
    paddingTop: 14,
  },
  body: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 24, gap: 18 },
});

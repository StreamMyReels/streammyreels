import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';
import { Button } from '../ui';
import { GAP, MAX_WIDTH } from './layout';

export function Header() {
  const { scheme, colors, toggle } = useTheme();
  return (
    <View
      style={[
        styles.top,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          alt=""
        />
        <Text
          role="heading"
          aria-level={1}
          style={[styles.brand, { color: colors.text }]}
        >
          StreamMyReels
        </Text>
        <Button
          icon={scheme === 'dark' ? 'sun' : 'moon'}
          label={`Use the ${scheme === 'dark' ? 'light' : 'dark'} theme`}
          onPress={toggle}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    borderBottomWidth: 1,
    alignItems: 'center',
    // Room for the phone's status bar.
    paddingTop: Platform.OS === 'web' ? 0 : 48,
  },
  header: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingLeft: GAP,
    paddingRight: 8,
  },
  logo: { width: 41, height: 34 },
  brand: { flex: 1, fontSize: 19, fontWeight: '700' },
});

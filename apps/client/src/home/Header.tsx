import { type ReactNode, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { SettingsSheet } from '../settings';
import { fonts, useTheme } from '../theme';
import { Button, usePage } from '../ui';

const themes = {
  machine: { icon: 'machine', name: 'same as this device' },
  light: { icon: 'sun', name: 'light' },
  dark: { icon: 'moon', name: 'dark' },
} as const;

/** The name, the tabs on wide screens, the theme button and the settings. */
export function Header({ children }: { children?: ReactNode }) {
  const { colors, choice, next, switchTheme } = useTheme();
  const { padding } = usePage();
  const [open, setOpen] = useState(false);
  return (
    <View
      style={[
        styles.header,
        { borderColor: colors.border, paddingHorizontal: padding },
      ]}
    >
      <View style={styles.side}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          alt=""
        />
        <Text style={[styles.brand, { color: colors.text }]}>
          StreamMyReels
        </Text>
      </View>
      {children}
      <View style={[styles.side, styles.end]}>
        <Button
          icon={themes[choice].icon}
          label={`Theme: ${themes[choice].name}. Switch to ${themes[next].name}`}
          onPress={switchTheme}
        />
        <Button
          icon="settings"
          label="Settings"
          onPress={() => setOpen(true)}
        />
        {open ? <SettingsSheet onClose={() => setOpen(false)} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    paddingBottom: 9,
    // Room for the phone's status bar.
    paddingTop: Platform.OS === 'web' ? 9 : 52,
  },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  end: {
    flex: 0,
    gap: 4,
    minWidth: 92,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  logo: { width: 41, height: 34 },
  brand: { fontSize: 21, fontFamily: fonts.heading },
});

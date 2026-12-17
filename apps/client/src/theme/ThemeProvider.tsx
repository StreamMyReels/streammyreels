import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
import { type ReactNode, useEffect, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { fontFiles } from './font-files';
import { nextChoice } from './next-choice';
import { palettes } from './palettes';
import type { Scheme } from './scheme';
import type { ThemeChoice } from './theme-choice';
import { ThemeContext } from './theme-context';

const STORAGE_KEY = 'theme';

/** Follows the system, until the user picks a theme. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [loaded, fontError] = useFonts(fontFiles);
  // undefined: not read yet.
  const [choice, setChoice] = useState<ThemeChoice>();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => setChoice(v === 'light' || v === 'dark' ? v : 'machine'))
      .catch(() => setChoice('machine'));
  }, []);

  const scheme = !choice || choice === 'machine' ? system : choice;
  useEffect(() => {
    // Scrollbars and other parts that the browser draws.
    if (Platform.OS === 'web') {
      document.documentElement.style.colorScheme = scheme;
    }
  }, [scheme]);

  // Waiting avoids a flash of the wrong theme or font.
  if (choice === undefined || !(loaded || fontError)) return null;

  const next = nextChoice(choice, system);
  const switchTheme = () => {
    setChoice(next);
    // Without storage, the choice lasts until the app closes.
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  };
  return (
    <ThemeContext
      value={{ scheme, colors: palettes[scheme], choice, next, switchTheme }}
    >
      {children}
    </ThemeContext>
  );
}

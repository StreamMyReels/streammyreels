import AsyncStorage from '@react-native-async-storage/async-storage';
import { type ReactNode, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { palettes } from './palettes';
import type { Scheme } from './scheme';
import { ThemeContext } from './theme-context';

const STORAGE_KEY = 'theme';

/** Follows the system, until the user picks the other theme. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  // undefined: not read yet. null: follow the system.
  const [choice, setChoice] = useState<Scheme | null>();

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => setChoice(v === 'light' || v === 'dark' ? v : null))
      .catch(() => setChoice(null));
  }, []);

  // Waiting avoids a flash of the wrong theme.
  if (choice === undefined) return null;

  const scheme = choice ?? system;
  const toggle = () => {
    const next = scheme === 'dark' ? 'light' : 'dark';
    const follow = next === system;
    setChoice(follow ? null : next);
    const saved = follow
      ? AsyncStorage.removeItem(STORAGE_KEY)
      : AsyncStorage.setItem(STORAGE_KEY, next);
    // Without storage, the choice lasts until the app closes.
    saved.catch(() => {});
  };
  return (
    <ThemeContext value={{ scheme, colors: palettes[scheme], toggle }}>
      {children}
    </ThemeContext>
  );
}

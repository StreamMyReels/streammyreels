import { useContext } from 'react';
import type { Theme } from './theme';
import { ThemeContext } from './theme-context';

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme needs a ThemeProvider');
  return theme;
}

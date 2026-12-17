import type { Colors } from './colors';
import type { Scheme } from './scheme';

// The documentation uses the same colors, in apps/docs/src/styles/brand.css.
export const palettes: Record<Scheme, Colors> = {
  light: {
    accent: '#d81b5a',
    fill: '#d81b5a',
    onFill: '#ffffff',
    blue: '#4553e6',
    onBlue: '#ffffff',
    background: '#f5f5fc',
    surface: '#ffffff',
    raised: '#ececf7',
    border: '#dcdbea',
    fieldBorder: '#8886a0',
    lane: '#d5d4e6',
    text: '#14131f',
    muted: '#5d5c74',
    danger: '#b3261e',
  },
  dark: {
    accent: '#f33777',
    fill: '#d81b5a',
    onFill: '#ffffff',
    blue: '#7c89ff',
    onBlue: '#12111c',
    background: '#12111c',
    surface: '#1d1b2a',
    raised: '#262438',
    border: '#322f47',
    fieldBorder: '#6f6c8c',
    lane: '#34314b',
    text: '#f2f1f7',
    muted: '#a3a2ba',
    danger: '#ff7a70',
  },
};

import type { Scheme } from './scheme';
import type { ThemeChoice } from './theme-choice';

/** Machine, the other theme, the machine's own theme, and around again. */
export function nextChoice(choice: ThemeChoice, system: Scheme): ThemeChoice {
  const other = system === 'dark' ? 'light' : 'dark';
  if (choice === 'machine') return other;
  return choice === other ? system : 'machine';
}

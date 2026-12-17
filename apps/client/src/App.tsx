import { Library } from './library';
import { ThemeProvider } from './theme';

export default function App() {
  return (
    <ThemeProvider>
      <Library />
    </ThemeProvider>
  );
}

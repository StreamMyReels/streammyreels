import { Home } from './home';
import { ThemeProvider } from './theme';

export default function App() {
  return (
    <ThemeProvider>
      <Home />
    </ThemeProvider>
  );
}

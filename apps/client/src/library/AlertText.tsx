import { Text } from 'react-native';
import { useTheme } from '../theme';

/** Tells what went wrong, also to screen readers. */
export function AlertText({ text }: { text: string }) {
  const { colors } = useTheme();
  if (!text) return null;
  return (
    <Text role="alert" style={{ color: colors.danger }}>
      {text}
    </Text>
  );
}

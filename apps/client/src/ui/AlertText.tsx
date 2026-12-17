import { Label } from './Label';

/** Tells what went wrong, also to screen readers. */
export function AlertText({ text }: { text: string }) {
  if (!text) return null;
  return (
    <Label role="alert" tone="danger">
      {text}
    </Label>
  );
}

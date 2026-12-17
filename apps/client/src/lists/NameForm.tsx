import { useState } from 'react';
import { Rise } from '../motion';
import { Button, Field } from '../ui';

interface Props {
  initial?: string;
  /** What the button says. */
  action: string;
  busy: boolean;
  onSubmit: (name: string) => void;
}

/** Asks for the name of a list. */
export function NameForm({ initial = '', action, busy, onSubmit }: Props) {
  const [name, setName] = useState(initial);
  const submit = () => {
    if (name.trim()) onSubmit(name.trim());
  };
  return (
    <Rise>
      <Field
        label="Name of the list"
        placeholder="Name of the list"
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        maxLength={100}
      >
        <Button
          kind="primary"
          label={action}
          disabled={busy || !name.trim()}
          onPress={submit}
        />
      </Field>
    </Rise>
  );
}

import type { Settings } from '@streammyreels/shared';
import { useEffect, useState } from 'react';
import { changeSettings, getSettings } from '../api';
import { AlertText, Label, Sheet, useAction } from '../ui';
import { CheckEvery } from './CheckEvery';

interface Props {
  onClose: () => void;
}

/** The settings of the user. Each change is saved at once. */
export function SettingsSheet({ onClose }: Props) {
  const [settings, setSettings] = useState<Settings>();
  const { error, run, setError } = useAction();

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch((cause: Error) => setError(cause.message));
  }, [setError]);

  const change = (checkEveryMinutes: number) =>
    run(async () => setSettings(await changeSettings({ checkEveryMinutes })));

  return (
    <Sheet title="Settings" onClose={onClose}>
      {settings ? (
        <CheckEvery minutes={settings.checkEveryMinutes} onChange={change} />
      ) : error ? null : (
        <Label tone="muted">Loading…</Label>
      )}
      <AlertText text={error} />
    </Sheet>
  );
}

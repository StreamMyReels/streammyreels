import type { Quality, Settings, UpdateSettings } from '@streammyreels/shared';
import { useEffect, useState } from 'react';
import { changeSettings, getSettings } from '../api';
import { AlertText, Choices, Label, Sheet, useAction } from '../ui';
import { describeMinutes } from './describe-minutes';

const MINUTES = [15, 30, 60, 180, 360, 720, 1440, 10080];
const QUALITIES: { value: Quality; name: string }[] = [
  { value: 'best', name: 'Best' },
  { value: '1080', name: '1080p' },
  { value: '720', name: '720p' },
  { value: '480', name: '480p' },
  { value: 'sound', name: 'Sound only' },
];
const DOWNLOADS = [1, 2, 3, 5, 10, 20];

/** The server may have been set to a value that is not among the choices. */
const withCurrent = (choices: number[], current: number) =>
  [...new Set([...choices, current])].sort((a, b) => a - b);

/** The settings of the user. Each change is saved at once. */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState<Settings>();
  const { error, run, setError } = useAction();

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch((cause: Error) => setError(cause.message));
  }, [setError]);

  const change = (changes: UpdateSettings) =>
    run(async () => setSettings(await changeSettings(changes)));

  return (
    <Sheet title="Settings" onClose={onClose}>
      {settings ? (
        <>
          <Choices
            label="Downloads at the same time"
            value={settings.activeDownloads}
            options={withCurrent(DOWNLOADS, settings.activeDownloads).map(
              (value) => ({ value, name: String(value) }),
            )}
            hint="With a lower number, those that run now still finish."
            onChange={(activeDownloads) => change({ activeDownloads })}
          />
          <Choices
            label="Quality of new downloads"
            value={settings.quality}
            options={QUALITIES}
            hint="If a video does not come in this quality, you get the closest one."
            onChange={(quality) => change({ quality })}
          />
          <Choices
            label="Show channels and playlists as"
            value={settings.view}
            options={[
              { value: 'cards', name: 'Cards' },
              { value: 'list', name: 'List' },
            ]}
            onChange={(view) => change({ view })}
          />
          <Choices
            label="Look for new videos every"
            value={settings.checkEveryMinutes}
            options={withCurrent(MINUTES, settings.checkEveryMinutes).map(
              (value) => ({ value, name: describeMinutes(value) }),
            )}
            hint="For all channels and playlists that you follow. Check now in the Channels tab looks right away."
            onChange={(checkEveryMinutes) => change({ checkEveryMinutes })}
          />
        </>
      ) : error ? null : (
        <Label tone="muted">Loading…</Label>
      )}
      <AlertText text={error} />
    </Sheet>
  );
}

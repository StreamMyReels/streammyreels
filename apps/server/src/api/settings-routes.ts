import { updateSettingsSchema } from '@streammyreels/shared';
import { Hono } from 'hono';
import type { AppOptions } from './app-options.ts';
import { OWNER } from './owner.ts';
import { readJson } from './read-json.ts';

export function settingsRoutes({
  userSettings,
}: Pick<AppOptions, 'userSettings'>): Hono {
  const app = new Hono();

  app.get('/', async (c) => c.json(await userSettings.get(OWNER)));

  app.patch('/', async (c) => {
    const changes = await readJson(
      c,
      updateSettingsSchema,
      'Choose between 5 minutes and a week',
    );
    return c.json(await userSettings.change(OWNER, changes));
  });

  return app;
}

import type { z } from 'zod';
import { settingsSchema } from './settings.ts';

export const updateSettingsSchema = settingsSchema.partial();
export type UpdateSettings = z.infer<typeof updateSettingsSchema>;

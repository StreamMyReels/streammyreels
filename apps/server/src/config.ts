import { z } from 'zod';

// The documentation shows these descriptions on its settings page.
export const envSchema = z.object({
  MAX_CONCURRENT_DOWNLOADS: z.coerce
    .number()
    .int()
    .min(1)
    .max(20)
    .default(2)
    .describe(
      'Downloads running at the same time, from 1 to 20, until you choose another number in the app.',
    ),
  CHECK_EVERY_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(10080)
    .default(60)
    .describe(
      'Minutes between looking for new videos in a followed channel or playlist, until you choose another time in the app.',
    ),
  RECHECK_HOURS: z.coerce
    .number()
    .int()
    .min(1)
    .max(8760)
    .default(24)
    .describe(
      'Hours between looking whether a downloaded video was deleted or replaced at its source.',
    ),
  DATA_DIR: z
    .string()
    .default('./data')
    .describe(
      'Folder for the database, the videos and unfinished downloads. The Docker image sets it to /data.',
    ),
  PORT: z.coerce
    .number()
    .int()
    .min(0)
    .max(65535)
    .default(8080)
    .describe('Port the server listens on. With Docker, inside the container.'),
  METRICS_PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .optional()
    .describe(
      'Port with measurements for Prometheus. Not served unless set. Anyone who can reach it can read them.',
    ),
  ROLE: z
    .enum(['all', 'api', 'worker'])
    .default('all')
    .describe(
      'What this process runs: "api" answers requests, "worker" downloads videos, "all" does both.',
    ),
  YT_DLP_PATH: z
    .string()
    .default('yt-dlp')
    .describe('The yt-dlp program. The Docker image includes one.'),
  WEB_DIR: z
    .string()
    .optional()
    .describe(
      'Folder with the built web client. Without it, only the API is served. Set in the Docker image.',
    ),
  ALLOWED_HOSTS: z
    .string()
    .optional()
    .describe(
      'Names that the app may be opened with, such as videos.example.com, with commas between them. IP addresses and local names always work.',
    ),
  CORS_ORIGIN: z
    .string()
    .optional()
    .describe(
      'Addresses of web clients served from somewhere else, as in development, with commas between them.',
    ),
});
export type Config = z.infer<typeof envSchema>;

export const loadConfig = (env: NodeJS.ProcessEnv): Config =>
  envSchema.parse(env);

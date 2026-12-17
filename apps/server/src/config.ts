import { z } from 'zod';

// The documentation shows these descriptions on its settings page.
export const envSchema = z.object({
  MAX_CONCURRENT_DOWNLOADS: z.coerce
    .number()
    .int()
    .min(1)
    .max(20)
    .default(2)
    .describe('Downloads running at the same time, from 1 to 20.'),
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
  CORS_ORIGIN: z
    .string()
    .optional()
    .describe(
      'Address of a web client served from somewhere else, as in development.',
    ),
});
export type Config = z.infer<typeof envSchema>;

export const loadConfig = (env: NodeJS.ProcessEnv): Config =>
  envSchema.parse(env);

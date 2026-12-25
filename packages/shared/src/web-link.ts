import { z } from 'zod';

// http(s) only: links reach yt-dlp's command line, where a leading "-" would
// be read as an option.
export const webLink = z.url({ protocol: /^https?$/ }).max(2000);

/** A number is the most lines a picture may have. */
export const qualities = ['best', '1080', '720', '480', 'sound'] as const;
export type Quality = (typeof qualities)[number];

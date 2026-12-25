export const views = ['cards', 'list'] as const;
export type View = (typeof views)[number];

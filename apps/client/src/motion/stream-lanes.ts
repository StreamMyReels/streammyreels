/** Everything is drawn on 320 by 180 units, the shape of a video. */
export const WIDTH = 320;
export const HEIGHT = 180;
const MIDDLE = HEIGHT / 2;
const START = 75;
const END = 216;
const BEND = (END - START) / 4;
const STEPS = 16;

/** Curves that fan out from the source and meet again at the library. */
export const lanes = [-3, -2, -1, 0, 1, 2, 3].map((n) => {
  const y = MIDDLE + n * 30;
  const path = `M${START} ${MIDDLE}C${START + BEND} ${y} ${END - BEND} ${y} ${END} ${MIDDLE}`;
  const points = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const u = 1 - t;
    const ends = u ** 3 + t ** 3;
    const bends = 3 * u * t;
    const dx =
      3 * u * u * BEND +
      6 * u * t * (END - START - 2 * BEND) +
      3 * t * t * BEND;
    const dy = 3 * (y - MIDDLE) * (u * u - t * t);
    return {
      t,
      x:
        u ** 3 * START +
        bends * u * (START + BEND) +
        bends * t * (END - BEND) +
        t ** 3 * END,
      y: ends * MIDDLE + bends * y,
      angle: `${(Math.atan2(dy, dx) * 180) / Math.PI}deg`,
    };
  });
  return { path, points };
});

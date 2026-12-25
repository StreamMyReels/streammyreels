import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './use-reduced-motion';

const DURATION_MS = 900;

/** Counts to a new value instead of jumping to it. */
export function useEasedNumber(target: number): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / DURATION_MS);
      current.current = from + (target - from) * (1 - (1 - t) ** 3);
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    if (from !== target) step();
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return reduced ? target : value;
}

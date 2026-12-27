import { useEffect, useRef, useState } from 'react';

// Follows a set of numbers, taking `ms` to reach new ones. The curve is the same as
// cubic-bezier(1/3, 0, 2/3, 1), so things that CSS moves alongside keep step.
export function useGlide(target: number[], ms: number): number[] {
  const [shown, setShown] = useState(target);
  const latest = useRef(shown);
  const key = target.join();

  useEffect(() => {
    const goal = key.split(',').map(Number);
    const from = latest.current;
    const still = ms === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let began: number | undefined;
    let frame = 0;

    function step(time: number) {
      began ??= time;
      const t = still ? 1 : Math.min((time - began) / ms, 1);
      const eased = t * t * (3 - 2 * t);
      latest.current = t === 1 ? goal : goal.map((value, i) => from[i] + (value - from[i]) * eased);
      setShown(latest.current);
      if (t < 1) frame = requestAnimationFrame(step);
    }

    if (from.join() !== key) frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [key, ms]);

  return ms === 0 ? target : shown;
}

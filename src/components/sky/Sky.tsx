import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { paintSky } from '../../lib/sky';

interface SkyProps {
  width: number;
  height: number;
  // The Sun's height at a share of the way along, from 0 to 1. Keep it the same function between
  // renders, because a new one means a new painting.
  sunAt: (share: number) => number;
  upright?: boolean;
}

// Paints again when the window moves to a screen with another scale.
function usePixelRatio(): number {
  const [ratio, setRatio] = useState(window.devicePixelRatio);
  useEffect(() => {
    const query = window.matchMedia(`(resolution: ${ratio}dppx)`);
    const update = () => setRatio(window.devicePixelRatio);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [ratio]);
  return ratio;
}

export default function Sky({ width, height, sunAt, upright = false }: SkyProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ratio = usePixelRatio();

  useLayoutEffect(() => {
    if (canvas.current) paintSky(canvas.current, sunAt, upright);
  }, [width, height, sunAt, upright, ratio]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      width={Math.round(width * ratio)}
      height={Math.round(height * ratio)}
      style={{ width, height }}
      className="absolute start-0 top-0"
    />
  );
}

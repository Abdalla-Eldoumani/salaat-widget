interface MarkProps {
  // Pixels from the start of the strip.
  at: number;
  upright?: boolean;
}

// The true place of a time: a short line in from the edge.
export function Tick({ at, upright = false, faint = false }: MarkProps & { faint?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute start-0 top-0 bg-white ${upright ? 'h-px w-1.5' : 'h-1.5 w-px'} ${faint ? 'opacity-60' : ''}`}
      style={{ transform: upright ? `translateY(${at - 0.5}px)` : `translateX(${at - 0.5}px)` }}
    />
  );
}

// Now: a small needle on the same edge. While a prayer's place is lit the needle stands on it.
export function Now({ at, upright = false, onLight = false }: MarkProps & { onLight?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 7"
      className={`absolute start-0 top-0 h-[7px] w-[10px] ${onLight ? 'fill-night' : 'fill-white'}`}
      style={{ transform: upright ? `translate(-1.5px, ${at - 3.5}px) rotate(-90deg)` : `translateX(${at - 5}px)` }}
    >
      <path d="M0 0h10L5 7z" />
    </svg>
  );
}

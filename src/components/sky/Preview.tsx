import type { DayView } from '../../types';
import { OVERLAY_DIMENSIONS } from '../../lib/constants';
import { startDrag } from '../../lib/drag';
import DayStrip from './DayStrip';

interface PreviewProps {
  // Null until there is a place to show.
  view: DayView | null;
  place: string;
  timeFormat: '12h' | '24h';
  timeZone?: string;
}

const HEIGHT = 64;
const MARGIN = 12;

// Across the top of setup and settings: today's sky with the choices made below it.
export default function Preview({ view, place, timeFormat, timeZone }: PreviewProps) {
  return (
    <div
      role="group"
      aria-label={view ? `Today in ${place}` : undefined}
      className="glide relative shrink-0 cursor-grab overflow-hidden bg-raised select-none"
      style={{ height: HEIGHT }}
      onMouseDown={startDrag}
    >
      {view && (
        <DayStrip
          view={view}
          width={OVERLAY_DIMENSIONS.settings.width}
          height={HEIGHT}
          lead={MARGIN}
          tail={MARGIN}
          leanLeft={MARGIN - 4}
          leanRight={MARGIN - 4}
          timeFormat={timeFormat}
          timeZone={timeZone}
          latinOnly
          glide={500}
        />
      )}
    </div>
  );
}

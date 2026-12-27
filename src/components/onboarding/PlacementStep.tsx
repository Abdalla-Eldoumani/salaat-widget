import { useMemo } from 'react';
import type { DayView, DockEdge } from '../../types';
import { WIDGET_DIMENSIONS } from '../../lib/constants';
import { getLayoutForEdge } from '../../lib/dock-engine';
import { sunHeight } from '../../lib/sun';
import Sky from '../sky/Sky';

interface PlacementStepProps {
  view: DayView;
  dockEdge: DockEdge;
  setDockEdge: (edge: DockEdge) => void;
}

const DESCRIPTION: Record<DockEdge, string> = {
  top: 'A bar along the top of the screen.',
  bottom: 'A bar along the bottom of the screen.',
  left: 'A tall panel down the left side.',
  right: 'A tall panel down the right side.',
  floating: 'A small window you can place anywhere.',
};

// A 1920 by 1080 screen at this width, with the widget at the same scale.
const SCREEN = 344;
const SCALE = SCREEN / 1920;

// Each choice sits where the widget would, with its name on the inner side. The one pixel past the
// edge keeps its line from doubling the screen's.
const CHOICES: { edge: DockEdge; label: string; place: string }[] = [
  { edge: 'top', label: 'Top', place: 'inset-x-24 -top-px flex-col pb-2' },
  { edge: 'left', label: 'Left', place: 'inset-y-10 -start-px items-center pe-3' },
  { edge: 'floating', label: 'Floating', place: 'inset-x-28 inset-y-10 flex-col justify-center' },
  { edge: 'right', label: 'Right', place: 'inset-y-10 -end-px flex-row-reverse items-center ps-3' },
  { edge: 'bottom', label: 'Bottom', place: 'inset-x-24 -bottom-px flex-col-reverse pt-2' },
];

export default function PlacementStep({ view, dockEdge, setDockEdge }: PlacementStepProps) {
  const { latitude, longitude, day } = view;
  const sunAt = useMemo(() => {
    return (share: number) => sunHeight(day.start + share * (day.end - day.start), latitude, longitude);
  }, [day, latitude, longitude]);

  return (
    <fieldset>
      <legend className="sr-only">Widget placement</legend>
      <div className="relative overflow-hidden rounded-lg border border-line bg-raised" style={{ width: SCREEN, height: 1080 * SCALE }}>
        {CHOICES.map(({ edge, label, place }) => {
          const layout = getLayoutForEdge(edge);
          const size = WIDGET_DIMENSIONS[layout];
          const [width, height] = [Math.round(size.width * SCALE), Math.round(size.height * SCALE)];
          const chosen = dockEdge === edge;
          return (
            <label key={edge} className={`absolute flex cursor-pointer items-center gap-1.5 text-[13px] leading-4 ${place}`}>
              <input type="radio" name="dock-edge" value={edge} checked={chosen} onChange={() => setDockEdge(edge)} className="peer sr-only" />
              <span
                className={`relative block shrink-0 overflow-hidden outline-offset-2 outline-ink peer-focus-visible:outline-2 ${chosen ? '' : 'border border-line bg-ground'}`}
                style={{ width, height }}
              >
                {chosen && <Sky width={width} height={height} sunAt={sunAt} upright={layout === 'vertical'} />}
              </span>
              <span className={chosen ? 'font-semibold' : ''}>{label}</span>
            </label>
          );
        })}
      </div>
      <p className="mt-3 text-sm leading-5" aria-live="polite">{DESCRIPTION[dockEdge]}</p>
    </fieldset>
  );
}

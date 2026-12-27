import type { WidgetViewProps } from '../../types';
import { WIDGET_DIMENSIONS } from '../../lib/constants';
import { BAR } from '../../lib/strip';
import DayStrip from '../sky/DayStrip';
import Controls from './Controls';
import NextPrayer from './NextPrayer';

// Along the top or bottom: today's sky lying down.
export default function Bar({ onSettingsOpen, ...props }: WidgetViewProps) {
  const { width, height } = WIDGET_DIMENSIONS.horizontal;
  const { lead, length, leanLeft, leanRight } = BAR;

  return (
    <>
      <DayStrip
        view={props.view}
        width={width}
        height={height}
        lead={lead}
        tail={width - lead - length}
        leanLeft={leanLeft}
        leanRight={leanRight}
        timeFormat={props.timeFormat}
        timeZone={props.city?.timeZone}
        lit={props.view.arrived}
      />
      {/* With the city's name there are three lines, and they close up to stay off the horizon. It is
          bright in a northern June, even at midnight, and white can't be read on it. */}
      <NextPrayer
        {...props}
        className="start-3.5 inset-y-0 flex flex-col justify-center text-[10px]"
        small="text-[13px] leading-4"
        large="text-[23px] leading-[26px]"
        cityClass="pb-[7px] [&_.countdown]:leading-5"
      />
      <Controls onSettingsOpen={onSettingsOpen} className="inset-y-0 end-1 items-center" buttonClass="h-7 w-6" />
    </>
  );
}

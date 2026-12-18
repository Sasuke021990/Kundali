import { copy } from '../copy';
import { DayCard, type DayCardProps } from './DayCard';
import { FullSheet } from './FullSheet';

export interface DaySheetProps extends DayCardProps {
  visible: boolean;
  onClose(): void;
}

/**
 * The day tapped on the calendar, opened over the whole screen.
 *
 * It pops up the moment a date is tapped, so the plan is in front of the
 * reader without scrolling past the rest of the tab to find it. Back returns
 * to the calendar.
 */
export function DaySheet({ visible, onClose, ...day }: DaySheetProps) {
  return (
    <FullSheet visible={visible} onClose={onClose} backLabel={copy.futureBackLabel} testID="day-sheet">
      <DayCard {...day} />
    </FullSheet>
  );
}

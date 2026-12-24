/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState } from '#jsx';

import { useWords } from './context';
import { Month, type MonthProps } from './month';

import s from './calendar.module.css';

type WidthProps = {
  /** As wide as the place it is in, such as a phone. Else as wide as its days. */
  fill?: boolean | undefined;
};

export type CalendarProps = MonthProps &
  WidthProps & {
    /** The day that is chosen: `2026-12-22`. */
    value: string | undefined;
    onChange: (day: string) => void;
  };

/**
 * One day out of a month. The arrows go through the days, Home and End through a week, Page Up and
 * Page Down through the months, with Shift through the years.
 */
export function Calendar({ value, onChange, ...props }: CalendarProps) {
  return <Month {...props} first={value} isSelected={(day) => day === value} onChoose={onChange} />;
}

/** While it is typed, one end or both may be missing. */
export type DateRange = { start: string | undefined; end: string | undefined };

export type RangeCalendarProps = MonthProps &
  WidthProps & {
    value: DateRange;
    /** Called with both ends, in their order. */
    onChange: (range: { start: string; end: string }) => void;
    /** What to do, for the first and for the second day: `['Choose the first day', 'Choose the last day']`. */
    hints?: readonly [string, string];
  };

/** From one day to another: choose the one, then the other. In any order. */
export function RangeCalendar({ value, onChange, hints, ...props }: RangeCalendarProps) {
  const words = useWords();
  const hintTexts = hints ?? [words.chooseFirstDay, words.chooseLastDay];
  /** The end that was chosen first, until the other is. */
  const [anchor, setAnchor] = useState<string | undefined>(undefined);
  const [reached, setReached] = useState('');
  const [start, end] =
    anchor === undefined ? [value.start, value.end ?? value.start] : [anchor, reached].toSorted();
  const choose = (day: string): void => {
    setReached(day);
    if (anchor === undefined) {
      setAnchor(day);
      return;
    }
    setAnchor(undefined);
    onChange(anchor < day ? { start: anchor, end: day } : { start: day, end: anchor });
  };
  return (
    <div>
      <Month
        {...props}
        first={value.start}
        isSelected={(day) => start !== undefined && end !== undefined && start <= day && day <= end}
        isEnd={(day) => day === start || day === end}
        onChoose={choose}
        onReach={setReached}
      />
      <div className={s['hint']} role="status">
        {hintTexts[anchor === undefined ? 0 : 1]}
      </div>
    </div>
  );
}

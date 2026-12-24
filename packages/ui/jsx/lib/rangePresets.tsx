/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { ariaBool } from '../aria';
import { Button } from '../button';
import type { DateRange } from './calendar';
import { useWords } from './context';

import s from './rangePresets.module.css';

export type RangePreset = {
  /** `Last 7 days` */
  label: string;
  value: { start: string; end: string };
};

/** Periods to take with one press, beside the calendar. */
export function RangePresets({
  presets,
  value,
  onChoose,
  children,
}: {
  presets: readonly RangePreset[];
  value: DateRange;
  onChoose: (value: RangePreset['value']) => void;
  children: ReactNode;
}) {
  const words = useWords();
  if (presets.length === 0) return <>{children}</>;
  return (
    <div className={s['sides']}>
      <div className={s['presets']} role="group" aria-label={words.periods}>
        {presets.map(({ label, value: period }) => (
          <Button
            key={label}
            quiet
            className={s['preset']}
            aria-pressed={ariaBool(value.start === period.start && value.end === period.end)}
            onClick={() => onChoose(period)}
          >
            {label}
          </Button>
        ))}
      </div>
      {children}
    </div>
  );
}

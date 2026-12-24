/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef } from '#jsx';

import { lookOf, type LookProps } from '../look';
import { spokenUnits, unitName, untilParts, type CountdownUnit } from './clockParts';
import { useLocale } from './context';
import { VisuallyHidden } from './layout';
import { useTicks } from './ticks';

import s from './countdown.module.css';

export type CountdownProps = LookProps & {
  /** The moment it counts down to: a `Date`, a time in milliseconds, or text that `Date` reads. */
  to: Date | number | string;
  /** What comes then, for screen readers: `Until the sale`. */
  label: string;
  /** Without the seconds: it then changes once a minute. */
  noSeconds?: boolean;
  /**
   * The moment to count from. With it the numbers stand still, and a server writes the same as the
   * browser. Without it, the browser's clock is used.
   */
  now?: Date | number | string;
  /** Called once when the moment comes while the page is open. */
  onDone?: () => void;
  /** Left out, the language of the provider or of the page. */
  locale?: string;
};

const UNITS: readonly CountdownUnit[] = ['day', 'hour', 'minute', 'second'];
const time = (moment: Date | number | string): number => new Date(moment).getTime();

/**
 * The days, hours, minutes and seconds until a moment: a sale, a launch, the end of an offer. The
 * names of the units are in the language of the app. Past the moment, all of it is zero.
 */
export function Countdown({
  to,
  label,
  noSeconds = false,
  now,
  onDone,
  locale: own,
  ...look
}: CountdownProps) {
  const locale = useLocale(own);
  const then = time(to);
  const isKnown = !Number.isNaN(then);
  // Without a moment there is nothing to wait for: a step from NaN would be no step at all
  const every = noSeconds ? 60_000 : 1000;
  const tick = useTicks(now === undefined && isKnown ? every : undefined, isKnown ? then : 0);
  const given = now === undefined ? tick : time(now);
  const from = Number.isNaN(given) ? undefined : given;
  const doneRef = useRef(onDone);
  // Only a moment that was still to come when the page was opened is told
  const waitsRef = useRef(false);
  const left = from === undefined ? undefined : then - from;
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (left === undefined) return;
    if (left > 0) waitsRef.current = true;
    else if (waitsRef.current) {
      waitsRef.current = false;
      doneRef.current?.();
    }
  }, [left]);
  if (!isKnown) return null;
  const parts = from === undefined ? undefined : untilParts(then, from);
  const units = noSeconds ? UNITS.slice(0, 3) : UNITS;
  return (
    <span {...lookOf(s['countdown'], look)} role="timer" aria-label={label}>
      {units.map((unit) => {
        const value = parts?.[`${unit}s`];
        return (
          <span key={unit} className={s['part']} aria-hidden="true">
            <span className={s['number']}>
              {value === undefined ? '--' : String(value).padStart(unit === 'day' ? 1 : 2, '0')}
            </span>
            <span className={s['unit']}>{unitName(value ?? 2, unit, locale)}</span>
          </span>
        );
      })}
      <VisuallyHidden>
        {parts === undefined
          ? ''
          : spokenUnits(
              units.map((unit) => [parts[`${unit}s`], unit] as const),
              locale,
            )}
      </VisuallyHidden>
    </span>
  );
}

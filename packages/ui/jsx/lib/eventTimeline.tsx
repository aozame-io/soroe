/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, type ReactNode } from '#jsx';

import type { Tone } from '../../src/badge';
import { useLocale } from './context';
import { eventRows, startOf, type EventUnit } from './eventRows';
import { EventTimelineRow, Mark, type Row } from './eventTimelineRow';
import { eventTimes } from './eventTimes';

import s from './eventTimeline.module.css';

export type { EventUnit } from './eventRows';

export type TimelineEvent = {
  /** Tells the events apart. */
  id: string;
  /** When it happened, as a clock on the wall shows it: `2026-12-22T09:30`. A day alone has no time. */
  at: string;
  /** What happened, in a few words. */
  title: ReactNode;
  /** More about it, below the title. */
  detail?: ReactNode;
  /** The `key` of one of `kinds`: it gives the dot its color and shape. */
  kind?: string;
  /** How large the dot is. Say in `title` what makes it large: the size is for the eye. */
  size?: 's' | 'm' | 'l';
};

export type EventKind = {
  /** What is under `kind` in the events of this kind. */
  key: string;
  /** Its name, above the rows and at each event. */
  label: string;
  /** The color of its dots. */
  tone?: Tone;
  /** A filled dot or a ring, so that the color is not the only sign. */
  shape?: 'dot' | 'ring';
};

export type EventPeriod = {
  /** Tells the periods apart. */
  id: string;
  /** What went on: `Outage`. */
  label: string;
  /** When it began: `2026-12-22T09:40`, or a whole day, `2026-12-22`. */
  start: string;
  /** When it ended. A whole day is the last one it was on. Left out, it still goes on. */
  end?: string;
  /** The color of the band. Left out, `danger`. */
  tone?: Tone;
};

export type EventTimelineProps = {
  /** What the list is of, for screen readers: `Events of the server`. */
  label: string;
  /** What happened, in any order. */
  events: readonly TimelineEvent[];
  /** What a row stands for. */
  unit?: EventUnit;
  /** The kinds of events, with their names, colors and shapes. */
  kinds?: readonly EventKind[];
  /** What went on for a while: a band beside the rows. */
  periods?: readonly EventPeriod[];
  /** The first time to show, even if nothing happened: `2026-12-22T00:00`. Left out, the first event or period. */
  from?: string;
  /** The last time to show. The hour or day it is in is still there. Left out, the last event or end of a period. */
  to?: string;
  /** Instead of the rows when there are none. */
  empty?: ReactNode;
};

const NO_KINDS: readonly EventKind[] = [];
const NO_PERIODS: readonly EventPeriod[] = [];

/** Many events, one row for each hour or day: dots side by side, and bands for what went on meanwhile. */
export function EventTimeline({
  label,
  events,
  unit = 'hour',
  kinds = NO_KINDS,
  periods = NO_PERIODS,
  from,
  to,
  empty,
}: EventTimelineProps) {
  const locale = useLocale(undefined);
  const rows = useMemo(
    () => eventRows(events, periods, { unit, from, to }),
    [events, periods, unit, from, to],
  );
  const yearOf = (slot: number | undefined): number => startOf(slot ?? 0, unit).getUTCFullYear();
  const withYear = yearOf(rows[0]?.start) !== yearOf(rows.at(-1)?.start);
  const times = useMemo(() => eventTimes(locale, unit, withYear), [locale, unit, withYear]);

  if (rows.length === 0) return empty === undefined ? null : <>{empty}</>;
  const lanes = Math.max(0, ...rows.flatMap((row) => row.bands.map((band) => band.lane + 1)));
  const byKey = new Map(kinds.map((kind) => [kind.key, kind]));
  /** The day above the first of its hours. An empty stretch over several days names them itself. */
  const dayOf = (row: Row | undefined): string | undefined => {
    if (unit === 'day' || row === undefined) return undefined;
    const day = times.dateOf(row.start);
    return day === times.dateOf(row.end - 1) ? day : undefined;
  };

  return (
    <div className={s['timeline']}>
      {kinds.length > 0 && (
        <ul className={s['legend']}>
          {kinds.map((kind) => (
            <li className={s['entry']} key={kind.key}>
              <Mark kind={kind} size="m" />
              {kind.label}
            </li>
          ))}
        </ul>
      )}
      <ol className={s['rows']} aria-label={label}>
        {rows.map((row, i) => {
          const day = dayOf(row);
          return (
            <EventTimelineRow
              key={`${unit}-${String(row.start)}`}
              row={row}
              lanes={lanes}
              date={day === dayOf(rows[i - 1]) ? undefined : day}
              kindOf={(event) => byKey.get(event.kind ?? '')}
              times={times}
            />
          );
        })}
      </ol>
    </div>
  );
}

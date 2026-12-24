/** How an event timeline writes its times, in the form of a country. */
import { MS_A_DAY } from './dates';
import { msOf, startOf, type EventUnit } from './eventRows';

type Slots = { start: number; end: number; isEmpty: boolean };

export type EventTimes = {
  /** The time of day of an event. Undefined for a whole day. */
  clock: (at: string) => string | undefined;
  /** `9:00`, `Tue, Dec 22`, or for an empty stretch `10:00 – 14:00`. */
  rowName: (row: Slots) => string;
  /** The day an hour is in, as a heading. */
  dateOf: (slot: number) => string;
  count: (count: number) => string;
};

/** `withYear` where the rows are in more than one year. */
export function eventTimes(locale: string, unit: EventUnit, withYear: boolean): EventTimes {
  const timeZone = 'UTC';
  const year = withYear ? 'numeric' : undefined;
  const clock = new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit' });
  const day = new Intl.DateTimeFormat(locale, {
    timeZone,
    year,
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
  const days = new Intl.DateTimeFormat(locale, { timeZone, year, month: 'short', day: 'numeric' });
  const hours = new Intl.DateTimeFormat(locale, {
    timeZone,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const number = new Intl.NumberFormat(locale);

  return {
    clock: (at) => (at.includes('T') ? clock.format(msOf(at)) : undefined),
    rowName: ({ start, end, isEmpty }) => {
      const from = startOf(start, unit);
      if (unit === 'day') {
        return end - start > 1 ? days.formatRange(from, startOf(end - 1, unit)) : day.format(from);
      }
      if (!isEmpty) return clock.format(from);
      const to = startOf(end, unit);
      // Midnight at its end is still the same day
      const isOneDay =
        Math.floor(from.getTime() / MS_A_DAY) === Math.floor((to.getTime() - 1) / MS_A_DAY);
      if (!isOneDay) return hours.formatRange(from, to);
      return `${clock.format(from)} – ${clock.format(to)}`;
    },
    dateOf: (slot) => day.format(startOf(slot, unit)),
    count: (count) => number.format(count),
  };
}

/**
 * The months of the calendars that are in use: Gregorian, Japanese, Buddhist, Islamic, Persian,
 * Hebrew and the others that `Intl` knows. Days stay the texts of dates.ts, whatever the calendar.
 */
import { addDays, dateOf, dayOf, daysIntoWeek, FIRST, LAST, MS_A_DAY, type Weekday } from './dates';

const CALENDARS_LIKE_GREGORY = new Set(['gregory', 'buddhist', 'japanese', 'roc', 'iso8601']);
/** Whether its months are those of `2026-12-22`, and only the years have other numbers. */
export const isLikeGregory = (calendar: string): boolean => CALENDARS_LIKE_GREGORY.has(calendar);

/** The calendar of a locale: its own, or the one that is asked for, as in `ja-JP-u-ca-japanese`. */
export const calendarOf = (locale: string): string =>
  new Intl.DateTimeFormat(locale).resolvedOptions().calendar;

const formats = new Map<string, Intl.DateTimeFormat>();
/** The number of a day in its month, and the name of the month. */
function inCalendar(day: string, calendar: string): { date: number; month: string } {
  const intl =
    formats.get(calendar) ??
    new Intl.DateTimeFormat(`en-u-nu-latn-ca-${calendar}`, {
      timeZone: 'UTC',
      month: 'long',
      day: 'numeric',
    });
  formats.set(calendar, intl);
  const parts = intl.formatToParts(dateOf(day));
  const of = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return { date: Number(of('day')), month: of('month') };
}

/** The first day of the month of a day. */
export function monthStart(day: string, calendar = 'gregory'): string {
  if (isLikeGregory(calendar)) return `${day.slice(0, 8)}01`;
  return addDays(day, 1 - inCalendar(day, calendar).date);
}

/** The first day of the month after. 32 days on is always in it: no month is longer, or two shorter. */
const nextStart = (first: string, calendar: string): string =>
  monthStart(addDays(first, 32), calendar);

function addGregorianMonths(day: string, count: number): string {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number);
  const months = year * 12 + month - 1 + count;
  if (months < 12) return FIRST;
  if (months >= 120_000) return LAST;
  const first = `${String(Math.floor(months / 12)).padStart(4, '0')}-${String((months % 12) + 1).padStart(2, '0')}-01`;
  const last = new Date(dateOf(first));
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return `${first.slice(0, 8)}${String(Math.min(date, last.getUTCDate())).padStart(2, '0')}`;
}

/** The same day of another month, or its last one: a month after January 31 is February 28. */
export function addMonths(day: string, count: number, calendar = 'gregory'): string {
  if (isLikeGregory(calendar)) return addGregorianMonths(day, count);
  const { date } = inCalendar(day, calendar);
  let first = monthStart(day, calendar);
  // oxlint-disable-next-line no-restricted-syntax -- months have different lengths: each begins where the one before ended
  for (let i = 0; i < Math.abs(count); i += 1)
    first = count > 0 ? nextStart(first, calendar) : monthStart(addDays(first, -1), calendar);
  const last = addDays(nextStart(first, calendar), -1);
  const same = addDays(first, date - 1);
  return same < last ? same : last;
}

/** The same day a year on or back. A Hebrew year has 12 or 13 months, a Coptic one 13. */
export function addYears(day: string, count: 1 | -1, calendar = 'gregory'): string {
  if (isLikeGregory(calendar)) return addGregorianMonths(day, count * 12);
  const { month } = inCalendar(day, calendar);
  const year = addMonths(day, count * 12, calendar);
  const thirteenth = addMonths(day, count * 13, calendar);
  return inCalendar(year, calendar).month !== month &&
    inCalendar(thirteenth, calendar).month === month
    ? thirteenth
    : year;
}

/** The six weeks that show the month of a day, with the days of the months around it. */
export function weeksOf(day: string, weekStart: Weekday, calendar = 'gregory'): string[][] {
  const first = monthStart(day, calendar);
  const start = dateOf(first).getTime() - daysIntoWeek(first, weekStart) * MS_A_DAY;
  return Array.from({ length: 6 }, (_week, week) =>
    Array.from({ length: 7 }, (_day, i) => dayOf(new Date(start + (week * 7 + i) * MS_A_DAY))),
  );
}

const DAY_MOVES: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

type Keys = { shift: boolean; rtl: boolean; weekStart: Weekday; calendar?: string };

/** The day a key leads to from another. Undefined: the key does nothing here. */
export function dayAt(
  key: string,
  from: string,
  { shift, rtl, weekStart, calendar }: Keys,
): string | undefined {
  const days = DAY_MOVES[key];
  if (days !== undefined) return addDays(from, rtl && Math.abs(days) === 1 ? -days : days);
  const into = daysIntoWeek(from, weekStart);
  if (key === 'Home') return addDays(from, -into);
  if (key === 'End') return addDays(from, 6 - into);
  if (key !== 'PageUp' && key !== 'PageDown') return undefined;
  const count = key === 'PageUp' ? -1 : 1;
  return shift ? addYears(from, count, calendar) : addMonths(from, count, calendar);
}

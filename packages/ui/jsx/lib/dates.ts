/**
 * Days as `2026-12-22`, as the date field of the browser writes them. They have no time and no time
 * zone, so a birthday stays the same day everywhere, and comparing the texts compares the days.
 */
const MS_A_DAY = 86_400_000;

/** For `Intl`, always with `timeZone: 'UTC'`. */
export const dateOf = (day: string): Date => new Date(`${day}T00:00:00Z`);
const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

const FIRST = '0001-01-01';
const LAST = '9999-12-31';
/** The day between two days that is nearest. */
export function within(day: string, min = FIRST, max = LAST): string {
  if (day < min) return min;
  return day > max ? max : day;
}

/** Stays in the years that a date field can write. */
export function addDays(day: string, count: number): string {
  const date = new Date(dateOf(day).getTime() + count * MS_A_DAY);
  const year = date.getUTCFullYear();
  if (year < 1) return FIRST;
  return year > 9999 ? LAST : dayOf(date);
}

/** The same day of another month, or its last one: a month after January 31 is February 28. */
export function addMonths(day: string, count: number): string {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number);
  const months = year * 12 + month - 1 + count;
  if (months < 12) return FIRST;
  if (months >= 120_000) return LAST;
  const first = `${String(Math.floor(months / 12)).padStart(4, '0')}-${String((months % 12) + 1).padStart(2, '0')}-01`;
  const last = new Date(dateOf(first));
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return `${first.slice(0, 8)}${String(Math.min(date, last.getUTCDate())).padStart(2, '0')}`;
}

/** 0 is Sunday. */
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** How many days before it the week began. */
const daysIntoWeek = (day: string, weekStart: Weekday): number =>
  (dateOf(day).getUTCDay() - weekStart + 7) % 7;

/** The six weeks that show the month of a day, with the days of the months around it. */
export function weeksOf(day: string, weekStart: Weekday): string[][] {
  const first = `${day.slice(0, 8)}01`;
  const start = dateOf(first).getTime() - daysIntoWeek(first, weekStart) * MS_A_DAY;
  return Array.from({ length: 6 }, (_week, week) =>
    Array.from({ length: 7 }, (_day, i) => dayOf(new Date(start + (week * 7 + i) * MS_A_DAY))),
  );
}

/** The day it is where the user is. */
export function localToday(now = new Date()): string {
  return dayOf(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** The day a week begins with in a language. Sunday where the browser does not say. */
export function weekStartOf(locale: string): Weekday {
  // A method in new browsers, a property in others, and in some neither
  type About = Intl.Locale & { getWeekInfo?: () => unknown; weekInfo?: unknown };
  const about: About = new Intl.Locale(locale);
  const info = about.getWeekInfo?.() ?? about.weekInfo;
  const isKnown = typeof info === 'object' && info !== null && 'firstDay' in info;
  return WEEKDAYS[isKnown ? Number(info.firstDay) % 7 : 0] ?? 0;
}

const DAY_MOVES: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/** The day a key leads to from another. Undefined: the key does nothing here. */
export function dayAt(
  key: string,
  from: string,
  { shift, rtl, weekStart }: { shift: boolean; rtl: boolean; weekStart: Weekday },
): string | undefined {
  const days = DAY_MOVES[key];
  if (days !== undefined) return addDays(from, rtl && Math.abs(days) === 1 ? -days : days);
  const into = daysIntoWeek(from, weekStart);
  if (key === 'Home') return addDays(from, -into);
  if (key === 'End') return addDays(from, 6 - into);
  if (key === 'PageUp') return addMonths(from, shift ? -12 : -1);
  if (key === 'PageDown') return addMonths(from, shift ? 12 : 1);
  return undefined;
}

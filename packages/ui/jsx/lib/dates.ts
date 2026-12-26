/**
 * Days as `2026-12-22`, as the date field of the browser writes them. They have no time and no time
 * zone, so a birthday stays the same day everywhere, and comparing the texts compares the days.
 */
export const MS_A_DAY = 86_400_000;

/** For `Intl`, always with `timeZone: 'UTC'`. */
export const dateOf = (day: string): Date => new Date(`${day}T00:00:00Z`);
export const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

export const FIRST = '0001-01-01';
export const LAST = '9999-12-31';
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

/** 0 is Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const weekdayOf = (day: string): Weekday => WEEKDAYS[dateOf(day).getUTCDay()] ?? 0;

/** How many days before it the week began. */
export const daysIntoWeek = (day: string, weekStart: Weekday): number =>
  (dateOf(day).getUTCDay() - weekStart + 7) % 7;

/** The day it is where the user is. */
export const localToday = (now = new Date()): string => todayIn(undefined, now);

/** The day it is in a time zone, such as that of a shop: `Asia/Tokyo`. For `today` of a calendar. */
export function todayIn(timeZone: string | undefined, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-u-ca-gregory-nu-latn', {
    ...(timeZone === undefined ? {} : { timeZone }),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const of = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return [of('year').padStart(4, '0'), of('month'), of('day')].join('-');
}

// Methods in new browsers, properties in others, and in some neither
type About = Intl.Locale &
  Partial<Record<'getWeekInfo' | 'getTextInfo', () => unknown>> &
  Partial<Record<'weekInfo' | 'textInfo', unknown>>;
const fieldOf = (info: unknown, name: string): unknown =>
  typeof info === 'object' && info !== null ? Reflect.get(info, name) : undefined;

/** The day a week begins with in a country. Sunday where the browser does not say. */
export function weekStartOf(locale: string): Weekday {
  const about: About = new Intl.Locale(locale);
  const first = fieldOf(about.getWeekInfo?.() ?? about.weekInfo, 'firstDay');
  return WEEKDAYS[Number(first ?? 0) % 7] ?? 0;
}

/** The days off in a country: Friday and Saturday in Egypt. Else Saturday and Sunday. */
export function weekendOf(locale: string): Weekday[] {
  const about: About = new Intl.Locale(locale);
  const days = fieldOf(about.getWeekInfo?.() ?? about.weekInfo, 'weekend');
  const known = Array.isArray(days) ? days.map((day) => Number(day) % 7) : [6, 0];
  return WEEKDAYS.filter((day) => known.includes(day));
}

/** The way a language is written. Undefined where the browser does not say: as the page has it. */
export function directionOf(locale: string): 'ltr' | 'rtl' | undefined {
  const about: About = new Intl.Locale(locale);
  const direction = fieldOf(about.getTextInfo?.() ?? about.textInfo, 'direction');
  return direction === 'ltr' || direction === 'rtl' ? direction : undefined;
}

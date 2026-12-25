/** The parts of a typed date: in which order a country writes them, and what they come to. */
import { calendarOf, isLikeGregory } from './calendars';
import { addDays, dateOf, localToday } from './dates';
import { digitsIn, numberIn, piecesOf, type Pieces, type Texts, type Typing } from './typing';

/** Their months are typed as words, or can come twice in a year. Those dates are typed as Gregorian. */
const NOT_TYPED = new Set(['chinese', 'dangi', 'hebrew']);

/** The locale with the calendar that dates are typed in. */
export function typedLocale(locale: string): string {
  if (!NOT_TYPED.has(calendarOf(locale))) return locale;
  return new Intl.Locale(locale, { calendar: 'gregory' }).toString();
}

type CalendarDay = { era: string; year: number; month: number; day: number };
type Era = { id: string; title: string; first: number; last: number };

const reader = (calendar: string): ((day: string) => CalendarDay) => {
  const intl = new Intl.DateTimeFormat(`en-u-nu-latn-ca-${calendar}`, {
    timeZone: 'UTC',
    era: 'short',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  return (day) => {
    const parts = intl.formatToParts(dateOf(day));
    const of = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
    return {
      era: of('era'),
      year: Number(of('year')),
      month: Number(of('month')),
      day: Number(of('day')),
    };
  };
};

const yearOf = (day: string): number => Number(day.slice(0, 4));
const write = (year: number, month: number, day: number): string | undefined => {
  if (year < 1 || year > 9999) return undefined;
  const text = [
    String(year).padStart(4, '0'),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
  const date = dateOf(text);
  // February 30 would be March 2
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? text : undefined;
};

/** The Japanese eras since the calendar has the Gregorian months (1873), the newest first. */
function erasOf(locale: string, read: (day: string) => CalendarDay): Era[] {
  const intl = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', era: 'short' });
  const titleOf = (day: string): string =>
    intl.formatToParts(dateOf(day)).find(({ type }) => type === 'era')?.value ?? '';
  const eras: Era[] = [];
  const years = Array.from({ length: yearOf(localToday()) + 2 - 1873 }, (_, i) => 1873 + i);
  years.forEach((year) => {
    [`${String(year)}-01-01`, `${String(year)}-12-31`].forEach((day) => {
      const { era: id, year: inEra } = read(day);
      const known = eras.find((era) => era.id === id);
      if (known === undefined)
        eras.unshift({ id, title: titleOf(day), first: year - inEra + 1, last: year });
      else known.last = year;
    });
  });
  const [now] = eras;
  if (now !== undefined) now.last = 9999;
  return eras;
}

/** The day that has these numbers, in a calendar whose months are its own. */
function search(wanted: CalendarDay, read: (day: string) => CalendarDay): string | undefined {
  const start = '0700-01-01';
  let [low, high] = [0, 3_300_000];
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time
  while (low <= high) {
    const at = Math.floor((low + high) / 2);
    const day = addDays(start, at);
    const found = read(day);
    const ahead = found.year - wanted.year || found.month - wanted.month || found.day - wanted.day;
    if (ahead === 0) return day;
    if (ahead < 0) low = at + 1;
    else high = at - 1;
  }
  return undefined;
}

/** How a date is typed in a locale. The calendar is that of the locale, as far as it can be typed. */
export function typedDate(given: string): Typing {
  const locale = typedLocale(given);
  const calendar = calendarOf(locale);
  const read = reader(calendar);
  const today = localToday();
  const now = read(today);
  const eras = calendar === 'japanese' ? erasOf(locale, read) : [];
  const offset = now.year - yearOf(today);
  const isOwnMonths = !isLikeGregory(calendar);
  /** 民國 99 and 令和 8 are whole years. Elsewhere `20` is the first half of one. */
  const isShort = now.year < 1000;
  const yearLength = isShort ? Math.max(2, String(now.year).length) : 4;
  const digits = digitsIn(locale);
  const two = (n: number): string => digits(n, 2);
  const pieces: Pieces = piecesOf(
    new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(dateOf(today)),
    eras.length > 0,
  );
  const textsOf = (day: string): Texts => {
    // Such as something else that was pasted
    if (Number.isNaN(dateOf(day).getTime())) return {};
    const parts = read(day);
    // Before the first year of the calendar. Empty, as another date would be a wrong one
    const isKnown =
      eras.length > 0 ? eras.some(({ id }) => id === parts.era) : parts.era === now.era;
    if (!isKnown) return {};
    return {
      era: parts.era,
      year: digits(parts.year, isShort ? 1 : 4),
      month: two(parts.month),
      day: two(parts.day),
    };
  };
  return {
    pieces,
    start: textsOf(today),
    choices: { era: eras },
    limits: {
      year: { min: 1, max: 10 ** yearLength - 1, length: yearLength },
      month: { min: 1, max: isOwnMonths ? 13 : 12, length: 2 },
      day: { min: 1, max: isOwnMonths ? 32 : 31, length: 2 },
    },
    textsOf,
    valueOf: (texts) => {
      const [year, month, day] = [texts.year, texts.month, texts.day].map(numberIn);
      if (year === undefined || month === undefined || day === undefined) return undefined;
      if (!isShort && year < 1000) return undefined;
      if (isOwnMonths) return search({ era: '', year, month, day }, read);
      if (eras.length === 0) return write(year - offset, month, day);
      const era = eras.find(({ id }) => id === (texts.era ?? now.era));
      if (era === undefined) return undefined;
      // Also 平成31年5月, which is 令和元年: it is still on papers
      const inWest = era.first + year - 1;
      return year < 1 || inWest > era.last ? undefined : write(inWest, month, day);
    },
  };
}

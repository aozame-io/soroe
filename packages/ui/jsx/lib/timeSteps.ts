/** The times and the months that a list offers, and their words in a language. */

const two = (n: number): string => String(n).padStart(2, '0');
/** Minutes since midnight of `09:30`, or undefined for what is no time. */
function minutesOf(time: string): number | undefined {
  const found = /^(?<hour>[01]\d|2[0-3]):(?<minute>[0-5]\d)$/u.exec(time)?.groups;
  return found === undefined ? undefined : Number(found['hour']) * 60 + Number(found['minute']);
}

/** Every `step` minutes from `min` to `max`, as `09:30`. Nothing for a range or a step that is none. */
export function timesBetween(min: string, max: string, step: number): string[] {
  const [from, to] = [minutesOf(min), minutesOf(max)];
  const by = Math.floor(step);
  if (from === undefined || to === undefined || !(by >= 1)) return [];
  return Array.from({ length: Math.max(0, Math.floor((to - from) / by) + 1) }, (_, i) => {
    const at = from + i * by;
    return `${two(Math.floor(at / 60))}:${two(at % 60)}`;
  });
}

/** A time as a country writes it: `9:30 AM`, `9:30`. */
export function timeWords(locale: string): (time: string) => string {
  const intl = new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
  });
  return (time) => {
    const at = minutesOf(time);
    return at === undefined ? time : intl.format(new Date(Date.UTC(2026, 0, 1, 0, at)));
  };
}

export type MonthWords = {
  /** The year comes before the month, as in Japanese and Chinese. */
  isYearFirst: boolean;
  /** `January` … `December`. */
  months: string[];
  year: (year: number) => string;
  /** The names of the two lists: `Month`, `Year`. */
  names: { month: string; year: string };
};

/** How a month of a year is written and named in a language. */
export function monthWords(locale: string): MonthWords {
  const both = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', year: 'numeric', month: 'long' });
  const types = both.formatToParts(new Date(Date.UTC(2026, 0, 1))).map(({ type }) => type);
  // On its own, not as in "the 3rd of January"
  const month = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', month: 'long' });
  const year = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', year: 'numeric' });
  const names = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
  // They stand alone, as the first words of a list: `month` becomes `Month`
  const titled = (word: string): string => word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
  return {
    isYearFirst: types.indexOf('year') < types.indexOf('month'),
    months: Array.from({ length: 12 }, (_, i) => month.format(new Date(Date.UTC(2026, i, 1)))),
    year: (y) => year.format(new Date(Date.UTC(y, 0, 1))),
    names: {
      month: titled(names.of('month') ?? 'Month'),
      year: titled(names.of('year') ?? 'Year'),
    },
  };
}

/** The year and the month of `2026-03`, as they are written there, or neither. */
export function partsOfMonth(value: string | undefined): { year: string; month: string } {
  const found = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/u.exec(value ?? '')?.groups;
  return { year: found?.['year'] ?? '', month: found?.['month'] ?? '' };
}

/** The years from that of `min` to that of `max`, as numbers. */
export function yearsBetween(min: string, max: string): number[] {
  const [from, to] = [Number(partsOfMonth(min).year), Number(partsOfMonth(max).year)];
  if (from === 0 || to < from) return [];
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** Writes a day or a time, which Excel keeps as a number of days, by the pieces of a format. */
import type { FormatSection, FormatToken } from './formatParts';

type Moment = {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
  second: number;
  /** The part of a second, from 0 to 1. */
  part: number;
  /** All the seconds since day 0, for `[h]`. */
  total: number;
};

const DAY = 86_400;
/** The last day Excel knows: the end of the year 9999. */
const LAST = 2_958_466;

/**
 * The day and the time of a number. Excel counts from the last day of 1899 and believes that 1900 had a
 * February 29, which is day 60. Files from old Macs count from 1904.
 */
function momentOf(serial: number, decimals: number, from1904: boolean): Moment | undefined {
  const scale = 10 ** decimals;
  const total = Math.round((serial + (from1904 ? 1462 : 0)) * DAY * scale) / scale;
  const days = Math.floor(total / DAY);
  if (days < 0 || days >= LAST) return undefined;
  const seconds = total - days * DAY;
  const whole = Math.floor(seconds + 1e-9);
  const time = {
    hour: Math.floor(whole / 3600),
    minute: Math.floor(whole / 60) % 60,
    second: whole % 60,
    part: Math.max(0, seconds - whole),
    total: from1904 ? total - 1462 * DAY : total,
    // Day 1 is a Sunday to Excel, as its February 29 moves the weekdays before it by one
    weekday: (days + 6) % 7,
  };
  if (days === 60) return { ...time, year: 1900, month: 2, day: 29 };
  if (days === 0) return { ...time, year: 1900, month: 1, day: 0 };
  const date = new Date(Date.UTC(1899, 11, days < 60 ? 31 : 30) + days * DAY * 1000);
  return {
    ...time,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

const names = new Map<string, Intl.DateTimeFormat>();

/** A name of a month or a weekday in a language. */
function nameOf(locale: string, options: Intl.DateTimeFormatOptions, date: Date): string {
  const key = `${locale} ${JSON.stringify(options)}`;
  let format = names.get(key);
  if (format === undefined) {
    format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    names.set(key, format);
  }
  return format.format(date);
}
const monthName = (locale: string, month: number, length: number): string =>
  nameOf(
    locale,
    { month: length === 3 ? 'short' : 'long' },
    new Date(Date.UTC(2024, month - 1, 1)),
  );
/** September 1, 2024 is a Sunday. */
const dayName = (locale: string, weekday: number, length: number): string =>
  nameOf(
    locale,
    { weekday: length === 3 ? 'short' : 'long' },
    new Date(Date.UTC(2024, 8, 1 + weekday)),
  );

const ERAS = [
  { from: 20_190_501, year: 2019, name: '令和', letter: 'R' },
  { from: 19_890_108, year: 1989, name: '平成', letter: 'H' },
  { from: 19_261_225, year: 1926, name: '昭和', letter: 'S' },
  { from: 19_120_730, year: 1912, name: '大正', letter: 'T' },
  { from: 0, year: 1868, name: '明治', letter: 'M' },
];
const eraOf = ({ year, month, day }: Moment) =>
  ERAS.find(({ from }) => year * 10_000 + month * 100 + day >= from);

const padded = (number: number, length: number): string => String(number).padStart(length, '0');

function fieldOf(
  { field, length }: FormatToken & { type: 'date' },
  now: Moment,
  locale: string,
  halves: boolean,
): string {
  switch (field) {
    case 'y': {
      return length <= 2 ? padded(now.year % 100, 2) : String(now.year);
    }
    case 'm': {
      if (length <= 2) return padded(now.month, length);
      const name = monthName(locale, now.month, length);
      // Five letters are the first letter of the name
      return length === 5 ? name.slice(0, 1) : name;
    }
    case 'd': {
      return length <= 2 ? padded(now.day, length) : dayName(locale, now.weekday, length);
    }
    case 'aaa': {
      return dayName('ja', now.weekday, length);
    }
    case 'h': {
      return padded(halves ? now.hour % 12 || 12 : now.hour, Math.min(length, 2));
    }
    case 'minute': {
      return padded(now.minute, Math.min(length, 2));
    }
    case 's': {
      return padded(now.second, Math.min(length, 2));
    }
    case 'g': {
      const era = eraOf(now);
      return (length === 1 ? era?.letter : length === 2 ? era?.name.slice(0, 1) : era?.name) ?? '';
    }
    case 'e':
  }
  return padded(now.year - (eraOf(now)?.year ?? 0) + 1, Math.min(length, 2));
}

const UNITS = { h: 3600, minute: 60, s: 1 } as const;

/** The day or the time by the format, or nothing for a number that is no day of Excel's. */
export function formatMoment(
  { tokens, language }: FormatSection,
  serial: number,
  { locale, from1904 }: { locale: string; from1904: boolean },
): string | undefined {
  const fraction = tokens.find((token) => token.type === 'fraction');
  const now = momentOf(serial, fraction?.type === 'fraction' ? fraction.length : 0, from1904);
  if (now === undefined) return undefined;
  const halves = tokens.some(({ type }) => type === 'noon');
  return tokens
    .map((token) => {
      switch (token.type) {
        case 'literal': {
          return token.text;
        }
        case 'date': {
          return fieldOf(token, now, language ?? locale, halves);
        }
        case 'elapsed': {
          return padded(Math.floor(now.total / UNITS[token.field] + 1e-9), token.length);
        }
        case 'fraction': {
          return now.part.toFixed(token.length).slice(1);
        }
        case 'noon': {
          const noon = now.hour < 12 ? 'AM' : 'PM';
          return token.short ? noon.slice(0, 1) : noon;
        }
        case 'slash': {
          return '/';
        }
        case 'point': {
          return '.';
        }
        case 'comma': {
          return ',';
        }
        case 'digit': {
          throw new Error('Not implemented yet: "digit" case');
        }
        case 'exponent': {
          throw new Error('Not implemented yet: "exponent" case');
        }
        case 'general': {
          throw new Error('Not implemented yet: "general" case');
        }
        case 'percent': {
          throw new Error('Not implemented yet: "percent" case');
        }
        case 'text': {
          throw new Error('Not implemented yet: "text" case');
        }
        default: {
          return '';
        }
      }
    })
    .join('');
}

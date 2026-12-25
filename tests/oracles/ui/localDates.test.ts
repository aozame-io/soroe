/**
 * Dates in the calendars and the digits of other countries. The expected months of the Islamic and
 * the Coptic calendar are counted here from the rules they have (30 and 29 days in turn with 11 leap
 * years in 30; twelve times 30 days and then 5 or 6), not asked of `Intl`.
 *
 *   islamic-civil  2026-12-22 is in the month that begins on 2026-12-11
 *   ja-JP-u-ca-japanese  1989-01-07 is typed as 昭和 64/01/07, and read back as the same day
 */
import { expect } from 'bun:test';

import { constantFrom, integer, record, tuple } from 'fast-check';

import { addMonths, monthStart, weeksOf } from '../../../packages/ui/jsx/lib/calendars';
import { typedDate } from '../../../packages/ui/jsx/lib/dateParts';
import { typedTime } from '../../../packages/ui/jsx/lib/timeParts';
import { range } from '../../range';
import { oracle } from '../oracle';

const DAY = 86_400_000;
const on = (start: string, days: number): string =>
  new Date(Date.parse(`${start}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

const LEAP_ISLAMIC = new Set([2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29]);
type Month = { start: string; length: number };
/** The months one after the other, from the year 1. */
const MONTHS: Record<'islamic-civil' | 'coptic', Month[]> = { 'islamic-civil': [], coptic: [] };
let days = 0;
range(1, 1601).forEach((year) => {
  range(1, 13).forEach((month) => {
    const length = month === 12 && LEAP_ISLAMIC.has(year % 30) ? 30 : 30 - ((month + 1) % 2);
    MONTHS['islamic-civil'].push({ start: on('0622-07-19', days), length });
    days += length;
  });
});
days = 0;
range(1, 1901).forEach((year) => {
  range(1, 14).forEach((month) => {
    const last = year % 4 === 3 ? 6 : 5;
    const length = month === 13 ? last : 30;
    MONTHS.coptic.push({ start: on('0284-08-29', days), length });
    days += length;
  });
});

oracle<['islamic-civil' | 'coptic', number, number, number]>({
  law: 'for every day, the month of another calendar has its own first day, days and next month',
  authority: 'packages/ui: Calendar shows the months of the calendar of its locale',
  inputs: tuple(
    constantFrom('islamic-civil', 'coptic'),
    integer({ min: 20, max: 19_000 }),
    integer({ min: 0, max: 29 }),
    integer({ min: -14, max: 14 }),
  ),
  edges: [
    ['coptic', 12, 4, 1], // the thirteenth month, of 5 days
    ['coptic', 11, 29, 1],
    ['islamic-civil', 23, 29, 1], // a leap year
    ['islamic-civil', 17_377, 12, -12],
  ],
  check: async ([calendar, at, date, count]) => {
    const { start = '', length = 0 } = MONTHS[calendar][at] ?? {};
    const other = MONTHS[calendar][at + count];
    const day = on(start, Math.min(date, length - 1));
    await Promise.resolve();
    expect(monthStart(day, calendar)).toBe(start);
    const own = Array.from({ length }, (_, i) => on(start, i));
    const shown = weeksOf(day, 0, calendar).flat();
    expect(shown.filter((one) => own.includes(one))).toEqual(own);
    if (other === undefined) return;
    const wanted = Math.min(date, length - 1, other.length - 1);
    expect(addMonths(day, count, calendar)).toBe(on(other.start, wanted));
  },
});

const LOCALES = [
  'ja-JP',
  'ja-JP-u-ca-japanese',
  'en-US',
  'ar-EG',
  'fa-IR',
  'th-TH',
  'zh-TW-u-ca-roc',
  'ar-SA-u-ca-islamic-umalqura',
  'am-ET-u-ca-ethiopic',
  'hi-IN-u-ca-indian',
  'he-IL-u-ca-hebrew',
];
oracle<[string, number]>({
  law: 'for every locale and day, what the field shows is read back as that day',
  authority: 'packages/ui: the value of DateField is the same in every language',
  inputs: tuple(constantFrom(...LOCALES), integer({ min: 0, max: 80_000 })),
  edges: [
    ['ja-JP-u-ca-japanese', 42_374], // 1989-01-07, the last day of 昭和
    ['ja-JP-u-ca-japanese', 42_375],
    ['ja-JP-u-ca-japanese', 53_444], // 2019-04-30, the last day of 平成
    ['fa-IR', 53_039], // around their new year
    ['th-TH', 55_210], // 2024-02-29
    ['zh-TW-u-ca-roc', 0],
    ['zh-TW-u-ca-roc', 14_243], // 1912-01-01
  ],
  check: async ([locale, count]) => {
    const day = on('1873-01-01', count);
    const typing = typedDate(locale);
    await Promise.resolve();
    // The years of the Republic of China begin in 1912. Never another day
    const isBefore = locale === 'zh-TW-u-ca-roc' && day < '1912-01-01';
    expect(typing.valueOf(typing.textsOf(day))).toBe(isBefore ? undefined : day);
  },
});

const two = (n: number): string => String(n).padStart(2, '0');
oracle<[string, { hour: number; minute: number; second: number }]>({
  law: 'for every locale and time, what the field shows is read back as that time',
  authority: 'packages/ui: the value of TimeField is the same in every language',
  inputs: tuple(
    constantFrom(
      'ja-JP',
      'en-US',
      'ar-EG',
      'ko-KR',
      'ja-JP-u-hc-h11',
      'en-u-hc-h24',
      'en-US-u-hc-h23',
    ),
    record({
      hour: integer({ min: 0, max: 23 }),
      minute: integer({ min: 0, max: 59 }),
      second: integer({ min: 0, max: 59 }),
    }),
  ),
  edges: ['en-US', 'ja-JP-u-hc-h11', 'en-u-hc-h24'].flatMap((locale) =>
    [0, 12, 23].map((hour): [string, { hour: number; minute: number; second: number }] => [
      locale,
      { hour, minute: 0, second: 0 },
    ]),
  ),
  check: async ([locale, { hour, minute, second }]) => {
    const time = [hour, minute, second].map(two).join(':');
    const typing = typedTime(locale, true);
    await Promise.resolve();
    expect(typing.valueOf(typing.textsOf(time))).toBe(time);
  },
});

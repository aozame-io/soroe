/**
 * The days of a calendar, for every day that a date field can write. The expected answers count
 * days one by one, with the lengths of the months written out, not with `Date`.
 *
 *   addMonths('2026-01-31', 1)  → '2026-02-28', the last day there is
 *   weeksOf('2026-12-22', 0)    → six weeks that begin on Sundays, and hold December once
 */
import { expect } from 'bun:test';

import { integer, record, tuple } from 'fast-check';

import { addMonths, weeksOf } from '../../../packages/ui/jsx/lib/calendars';
import { addDays, type Weekday } from '../../../packages/ui/jsx/lib/dates';
import { range } from '../../range';
import { oracle } from '../oracle';

const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const lengthOf = (y: number, m: number): number =>
  [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 0;
type Day = { y: number; m: number; d: number };
const write = ({ y, m, d }: Day): string =>
  [String(y).padStart(4, '0'), String(m).padStart(2, '0'), String(d).padStart(2, '0')].join('-');
const next = ({ y, m, d }: Day): Day => {
  if (d < lengthOf(y, m)) return { y, m, d: d + 1 };
  return m < 12 ? { y, m: m + 1, d: 1 } : { y: y + 1, m: 1, d: 1 };
};
const days = record({
  y: integer({ min: 2, max: 9997 }),
  m: integer({ min: 1, max: 12 }),
  d: integer({ min: 1, max: 31 }),
}).map(({ y, m, d }) => ({ y, m, d: Math.min(d, lengthOf(y, m)) }));
const day = (y: number, m: number, d: number): Day => ({ y, m, d });

oracle<[Day, number]>({
  law: 'for every day, some days later is that many days on in the calendar, and the same back',
  authority: 'packages/ui: the arrows of Calendar go through the days one by one',
  inputs: tuple(days, integer({ min: 0, max: 400 })),
  edges: [
    [day(2024, 2, 28), 1],
    [day(2100, 2, 28), 1],
    [day(2026, 12, 31), 1],
    [day(99, 12, 31), 1],
  ],
  check: async ([from, count]) => {
    let to = from;
    range(0, count).forEach(() => {
      to = next(to);
    });
    await Promise.resolve();
    expect(addDays(write(from), count)).toBe(write(to));
    expect(addDays(write(to), -count)).toBe(write(from));
  },
});

oracle<[Day, number]>({
  law: 'for every day, some months later is the same day of that month, or its last one',
  authority: 'packages/ui: Page Up and Page Down of Calendar, as in the ARIA Authoring Practices',
  inputs: tuple(days, integer({ min: -12, max: 12 })),
  edges: [
    [day(2026, 1, 31), 1],
    [day(2024, 2, 29), 12],
    [day(2026, 1, 15), -1],
    [day(2026, 12, 15), 1],
  ],
  check: async ([{ y, m, d }, count]) => {
    let [year, month] = [y, m];
    range(0, Math.abs(count)).forEach(() => {
      month += Math.sign(count);
      if (month === 0) [year, month] = [year - 1, 12];
      if (month === 13) [year, month] = [year + 1, 1];
    });
    await Promise.resolve();
    expect(addMonths(write({ y, m, d }), count)).toBe(
      write({ y: year, m: month, d: Math.min(d, lengthOf(year, month)) }),
    );
  },
});

oracle<[Day, number]>({
  law: 'for every month, six weeks begin on the wanted weekday and hold each of its days once',
  authority: 'packages/ui: Calendar always shows six weeks, so that it does not change its height',
  inputs: tuple(days, integer({ min: 0, max: 6 })),
  edges: [
    [day(2026, 2, 1), 0],
    [day(2026, 8, 31), 1],
    [day(2026, 5, 1), 5],
  ],
  check: async ([{ y, m, d }, start]) => {
    const weeks = weeksOf(write({ y, m, d }), start as Weekday);
    await Promise.resolve();
    expect(weeks.map((week) => week.length)).toEqual([7, 7, 7, 7, 7, 7]);
    const own = Array.from({ length: lengthOf(y, m) }, (_, i) => write({ y, m, d: i + 1 }));
    const shown = weeks.flat();
    expect(shown.filter((one) => own.includes(one))).toEqual(own);
    // 2023-01-01 was a Sunday: the days from there to the first shown, by a count of whole years
    const before = (year: number): number =>
      year * 365 + Math.floor(year / 4) - Math.floor(year / 100) + Math.floor(year / 400);
    let count = before(y - 1) - before(2022);
    range(1, m).forEach((month) => {
      count += lengthOf(y, month);
    });
    const weekday = ((count % 7) + 7) % 7;
    expect(shown.indexOf(own[0] ?? '')).toBe((weekday - start + 7) % 7);
  },
});

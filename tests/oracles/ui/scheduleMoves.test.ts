/**
 * Moving an event of a schedule (docs/ui/components/dates.md, "Moving an event"). The expected
 * times are counted here in milliseconds with `Date`, not with the helpers of the schedule.
 *
 *   09:30–10:00 on 2026-12-22, one day and 15 minutes on  →  09:45–10:15 on 2026-12-23
 *   2026-12-24 to 2026-12-25 (whole days), two days back   →  2026-12-22 to 2026-12-23
 */
import { expect } from 'bun:test';

import { boolean, integer, record } from 'fast-check';

import { shifted, stretched } from '../../../packages/ui/jsx/lib/scheduleMoves';
import { oracle } from '../oracle';

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const FIRST = Date.parse('2026-01-01T00:00:00Z');

type Move = {
  day: number;
  start: number;
  length: number;
  isWhole: boolean;
  days: number;
  quarters: number;
};

const text = (ms: number, isWhole: boolean): string =>
  new Date(ms).toISOString().slice(0, isWhole ? 10 : 16);
const ms = (at: string): number => Date.parse(at.includes('T') ? `${at}:00Z` : `${at}T00:00:00Z`);

oracle<Move>({
  law: 'for every event and every move, the event is as long as before and starts that much later; whole days move by days only, and minutes that would leave the day of the start stop at its ends',
  authority: 'docs/ui/components/dates.md "Moving an event"; the comment on `shifted`',
  inputs: record({
    day: integer({ min: 0, max: 800 }),
    start: integer({ min: 0, max: 1439 }),
    length: integer({ min: 0, max: 3000 }),
    isWhole: boolean(),
    days: integer({ min: -400, max: 400 }),
    quarters: integer({ min: -96, max: 96 }),
  }),
  edges: [
    { day: 355, start: 570, length: 30, isWhole: false, days: 1, quarters: 1 },
    { day: 355, start: 0, length: 60, isWhole: false, days: 0, quarters: -1 },
    { day: 355, start: 1425, length: 60, isWhole: false, days: 0, quarters: 1 },
    { day: 355, start: 1430, length: 0, isWhole: false, days: 0, quarters: 1 },
    { day: 355, start: 1430, length: 600, isWhole: false, days: -1, quarters: 0 },
    { day: 364, start: 1380, length: 120, isWhole: false, days: 1, quarters: 0 },
    { day: 357, start: 0, length: 1440, isWhole: true, days: -2, quarters: 4 },
    { day: 58, start: 600, length: 2880, isWhole: false, days: 1, quarters: 0 },
  ],
  check: async ({ day, start, length, isWhole, days, quarters }) => {
    const from = FIRST + day * DAY + (isWhole ? 0 : start * MINUTE);
    const span = isWhole ? Math.floor(length / 1440) * DAY : length * MINUTE;
    const event = { start: text(from, isWhole), end: text(from + span, isWhole) };
    const moved = shifted(event, { days, minutes: quarters * 15 });
    // Minutes take the start no further than midnight before it, and the last quarter of its day
    const wanted = start + quarters * 15;
    const kept = quarters === 0 ? start : Math.max(0, Math.min(wanted, Math.max(1425, start)));
    const to = from + days * DAY + (isWhole ? 0 : (kept - start) * MINUTE);
    expect(moved).toEqual({ start: text(to, isWhole), end: text(to + span, isWhole) });
    expect(ms(moved.end) - ms(moved.start)).toBe(span);
  },
});

oracle<Move>({
  law: 'for every event and every change of its end, the event begins when it did and is that much longer, but never shorter than a quarter of an hour, or than one day for whole days, which change by days only',
  authority:
    'docs/ui/components/dates.md "Changing how long an event is"; the comment on `stretched`',
  inputs: record({
    day: integer({ min: 0, max: 800 }),
    start: integer({ min: 0, max: 1439 }),
    length: integer({ min: 0, max: 3000 }),
    isWhole: boolean(),
    days: integer({ min: -5, max: 5 }),
    quarters: integer({ min: -96, max: 96 }),
  }),
  edges: [
    { day: 355, start: 570, length: 30, isWhole: false, days: 0, quarters: 1 },
    { day: 355, start: 570, length: 30, isWhole: false, days: 0, quarters: -1 },
    { day: 355, start: 570, length: 30, isWhole: false, days: 0, quarters: -2 },
    { day: 355, start: 570, length: 0, isWhole: false, days: 0, quarters: 0 },
    { day: 355, start: 1425, length: 15, isWhole: false, days: 0, quarters: 1 },
    { day: 364, start: 1380, length: 120, isWhole: false, days: 1, quarters: 0 },
    { day: 357, start: 0, length: 1440, isWhole: true, days: -1, quarters: 4 },
    { day: 357, start: 0, length: 1440, isWhole: true, days: -2, quarters: 0 },
    { day: 357, start: 0, length: 0, isWhole: true, days: 3, quarters: 0 },
  ],
  check: async ({ day, start, length, isWhole, days, quarters }) => {
    const from = FIRST + day * DAY + (isWhole ? 0 : start * MINUTE);
    const span = isWhole ? Math.floor(length / 1440) * DAY : length * MINUTE;
    const event = { start: text(from, isWhole), end: text(from + span, isWhole) };
    const changed = stretched(event, { days, minutes: quarters * 15 });
    const wanted = span + days * DAY + (isWhole ? 0 : quarters * 15 * MINUTE);
    const least = isWhole ? 0 : 15 * MINUTE;
    expect(changed).toEqual({
      start: event.start,
      end: text(from + Math.max(wanted, least), isWhole),
    });
  },
});

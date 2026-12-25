/**
 * The rows of an event timeline tell all that happened, once and in order, and leave out no time.
 *
 *   events at 9:10 and 12:00           → rows 9, 10–12, 12
 *   an outage from 9:30 until 10:00    → rows 9 and 10–…: nothing of it is in the second one
 *
 * The expected answer is worked out hour by hour from the inputs, without rows: what is in each hour,
 * and how much of it each period takes.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, option, record, type Arbitrary } from 'fast-check';

import { eventRows } from '../../../packages/ui/jsx/lib/eventRows';
import { range } from '../../range';
import { oracle } from '../oracle';

/** In minutes since the start of the first day. */
type Period = { start: number; length: number | null };
type Input = { events: number[]; periods: Period[]; unit: 'hour' | 'day' };

const DAY = Date.UTC(2026, 11, 30);
const textOf = (minute: number): string =>
  new Date(DAY + minute * 60_000).toISOString().slice(0, 16);

const minute = integer({ min: 0, max: 5 * 1440 });
const inputs: Arbitrary<Input> = record({
  events: array(minute, { maxLength: 12 }),
  periods: array(record({ start: minute, length: option(integer({ min: 0, max: 3000 })) }), {
    maxLength: 4,
  }),
  unit: constantFrom('hour', 'day'),
});

oracle({
  law: 'every event is in the one row of its time, and the rows leave out no time and no part of a period',
  authority: 'docs/ui/components/data.md, "Many events"',
  inputs,
  edges: [
    { events: [], periods: [], unit: 'hour' },
    { events: [0, 59, 60], periods: [{ start: 60, length: 60 }], unit: 'hour' },
    { events: [1439, 1440], periods: [{ start: 0, length: 0 }], unit: 'day' },
    { events: [300], periods: [{ start: 0, length: null }], unit: 'hour' },
    {
      events: [],
      periods: [
        { start: 60, length: 120 },
        { start: 180, length: 10 },
      ],
      unit: 'hour',
    },
  ],
  check: async ({ events, periods, unit }) => {
    const size = unit === 'hour' ? 60 : 1440;
    const rows = eventRows(
      events.map((at, id) => ({ id, minute: at, at: textOf(at) })),
      periods.map(({ start, length }, id) => ({
        id,
        start: textOf(start),
        ...(length === null ? {} : { end: textOf(start + length) }),
      })),
      { unit },
    );
    const first = DAY / 60_000 / size;

    // One after the other, without a hole
    expect(rows.slice(1).map((row) => row.start)).toEqual(rows.slice(0, -1).map((row) => row.end));
    expect(rows.every((row) => row.isEmpty || row.end === row.start + 1)).toBe(true);

    const slotOf = (at: number): number => first + Math.floor(at / size);
    const told = rows.flatMap((row) =>
      row.events.map((event) => ({ id: event.id, row: row.start })),
    );
    expect(told).toEqual(
      events
        .map((at, id) => ({ id, at }))
        .toSorted((a, b) => a.at - b.at || a.id - b.id)
        .map(({ id, at }) => ({ id, row: slotOf(at) })),
    );

    periods.forEach(({ start, length }, id) => {
      const end = length === null ? Infinity : start + length;
      rows.forEach((row) => {
        range(row.start, row.end).forEach((slot) => {
          const from = (slot - first) * size;
          const taken = Math.max(0, Math.min(end, from + size) - Math.max(start, from)) / size;
          const band = row.bands.find(({ period }) => period.id === id);
          expect(band === undefined ? 0 : band.to - band.from).toBeCloseTo(taken, 6);
        });
      });
    });
    // Two periods at once are never in the same lane
    rows.forEach(({ bands }) => {
      expect(new Set(bands.map((band) => band.lane)).size).toBe(bands.length);
    });
  },
});

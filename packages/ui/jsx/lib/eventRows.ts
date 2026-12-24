/**
 * The rows of an event timeline: one for each hour or day in which something happened, and one for all
 * the empty ones between two of them. Times are texts as in ./scheduleTimes.ts: `2026-12-22T09:30`, or a
 * whole day, `2026-12-22`.
 */
import { MS_A_DAY } from './dates';

export type EventUnit = 'hour' | 'day';

type Moment = { at: string };
/** What went on for a while. Without an end it still goes on. */
type Lasting = { start: string; end?: string | undefined };

/** As much of a period as is in one row. `from` and `to` are parts of the height of the row, 0 to 1. */
export type Band<P> = {
  period: P;
  lane: number;
  from: number;
  to: number;
  begins: boolean;
  ends: boolean;
};

/** The hours or days from `start` until `end`, counted from 1970. An empty stretch has no events. */
export type EventRow<E, P> = {
  start: number;
  end: number;
  isEmpty: boolean;
  events: E[];
  bands: Band<P>[];
};

const UNIT_MS: Record<EventUnit, number> = { hour: 3_600_000, day: MS_A_DAY };
const isWholeDay = (at: string): boolean => !at.includes('T');

/** A time in milliseconds as if it was one in UTC, so that every day has 24 hours. NaN if it is none. */
export const msOf = (at: string): number => Date.parse(isWholeDay(at) ? `${at}T00:00Z` : `${at}Z`);

/** The start of an hour or day, for `Intl` with `timeZone: 'UTC'`. */
export const startOf = (slot: number, unit: EventUnit): Date => new Date(slot * UNIT_MS[unit]);

/** Where a period ends, in milliseconds. A whole day is over at its end. */
function endOf({ start, end }: Lasting): number {
  if (end === undefined) return Infinity;
  const ms = msOf(end) + (isWholeDay(end) ? MS_A_DAY : 0);
  return Math.max(ms, msOf(start));
}

type Stretch<P> = {
  period: P;
  from: number;
  to: number;
  first: number;
  last: number;
  lane: number;
};

/** The periods by their start, each in the first lane that is free in all of its rows. */
function stretchesOf<P extends Lasting>(periods: readonly P[], size: number): Stretch<P>[] {
  const until: number[] = [];
  return periods
    .map((period) => ({ period, from: msOf(period.start) / size, to: endOf(period) / size }))
    .filter(({ from, to }) => !Number.isNaN(from + to))
    .toSorted((a, b) => a.from - b.from)
    .map((stretch) => {
      const first = Math.floor(stretch.from);
      const last = Math.max(first, Math.ceil(stretch.to) - 1);
      const free = until.findIndex((end) => end < first);
      const lane = free === -1 ? until.length : free;
      until[lane] = last;
      return { period: stretch.period, from: stretch.from, to: stretch.to, first, last, lane };
    });
}

export type EventRowsOptions = {
  unit: EventUnit;
  /** The first and the last time to show, even if nothing happened then. */
  from?: string | undefined;
  to?: string | undefined;
};

export function eventRows<E extends Moment, P extends Lasting>(
  events: readonly E[],
  periods: readonly P[],
  { unit, from, to }: EventRowsOptions,
): EventRow<E, P>[] {
  const size = UNIT_MS[unit];
  const stretches = stretchesOf(periods, size);
  const bySlot = new Map<number, { ms: number; event: E }[]>();
  for (const event of events) {
    const ms = msOf(event.at);
    if (Number.isNaN(ms)) continue;
    const slot = Math.floor(ms / size);
    const same = bySlot.get(slot);
    if (same === undefined) bySlot.set(slot, [{ ms, event }]);
    else same.push({ ms, event });
  }

  // A row of its own too where a period begins or ends: an empty stretch is in it as a whole or not at all
  const busy = new Set(bySlot.keys());
  for (const { first, last } of stretches) {
    busy.add(first);
    if (last !== Infinity) busy.add(last);
  }
  const known = [...busy].toSorted((a, b) => a - b);
  const edge = (at: string | undefined, other: number | undefined): number | undefined => {
    const ms = at === undefined ? Number.NaN : msOf(at);
    return Number.isNaN(ms) ? other : Math.floor(ms / size);
  };
  const begin = edge(from, known[0]);
  const finish = edge(to, known.at(-1));
  if (begin === undefined || finish === undefined) return [];

  const bandsOf = (slot: number): Band<P>[] =>
    stretches
      .filter(({ first, last }) => first <= slot && slot <= last)
      .map((stretch) => ({
        period: stretch.period,
        lane: stretch.lane,
        from: Math.max(0, stretch.from - slot),
        to: Math.min(1, stretch.to - slot),
        begins: stretch.first === slot,
        ends: stretch.last === slot,
      }));
  const emptyRow = (start: number, end: number): EventRow<E, P> => ({
    start,
    end,
    isEmpty: true,
    events: [],
    bands: bandsOf(start),
  });

  const rows: EventRow<E, P>[] = [];
  let next = begin;
  for (const slot of known) {
    if (slot < begin || slot > finish) continue;
    if (slot > next) rows.push(emptyRow(next, slot));
    const here = (bySlot.get(slot) ?? []).toSorted((a, b) => a.ms - b.ms);
    rows.push({
      start: slot,
      end: slot + 1,
      isEmpty: false,
      events: here.map(({ event }) => event),
      bands: bandsOf(slot),
    });
    next = slot + 1;
  }
  if (next <= finish) rows.push(emptyRow(next, finish + 1));
  return rows;
}

/** How many of the dots of a row are drawn. */
export const MOST_DOTS = 60;
const SIZES = { s: 0, m: 1, l: 2 };

/** The events a row draws, in their order. Where there are too many, the small and late ones are left out. */
export function drawnOf<E extends { size?: keyof typeof SIZES | undefined }>(
  events: readonly E[],
): E[] {
  if (events.length <= MOST_DOTS) return [...events];
  const sizeOf = (index: number): number => SIZES[events[index]?.size ?? 's'];
  const kept = new Set(
    [...events.keys()].toSorted((a, b) => sizeOf(b) - sizeOf(a) || a - b).slice(0, MOST_DOTS),
  );
  return events.filter((_, index) => kept.has(index));
}

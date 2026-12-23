/** Where an event of a schedule goes when it is moved: by a key, or by a pointer that let it go. */
import { addDays, dateOf, MS_A_DAY } from './dates';
import {
  atMinutes,
  dayPart,
  isWholeDay,
  minutesOf,
  type ScheduleView,
  type Times,
} from './scheduleTimes';

/** How far an event is moved. */
export type Step = { days: number; minutes: number };

const A_DAY = 1440;
/** The minutes a key moves an event by, and what a pointer is rounded to. */
const SNAP = 15;

export const daysBetween = (from: string, to: string): number =>
  Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / MS_A_DAY);

/** The start after the minutes: on the same day, and not later than its last quarter of an hour. */
function startAfter(start: number, minutes: number): number {
  if (minutes === 0) return start;
  return Math.max(0, Math.min(start + minutes, Math.max(A_DAY - SNAP, start)));
}

/**
 * The times of an event that many days and minutes later. It stays as long as it was. Whole days
 * only move by days, and the minutes never take the start to another day.
 */
export function shifted(event: Times, { days, minutes }: Step): Times {
  if (isWholeDay(event))
    return { start: addDays(event.start, days), end: addDays(event.end, days) };
  const day = addDays(dayPart(event.start), days);
  const length =
    daysBetween(dayPart(event.start), dayPart(event.end)) * A_DAY +
    minutesOf(event.end) -
    minutesOf(event.start);
  const from = startAfter(minutesOf(event.start), minutes);
  const to = from + Math.max(length, 0);
  return {
    start: atMinutes(day, from),
    end: atMinutes(addDays(day, Math.floor(to / A_DAY)), to % A_DAY),
  };
}

/**
 * The times of an event that ends that much later, or earlier. It begins when it did, and stays a
 * quarter of an hour long at least; whole days stay one day at least, and only change by days.
 */
export function stretched(event: Times, { days, minutes }: Step): Times {
  const { start } = event;
  if (isWholeDay(event)) {
    const end = addDays(event.end, days);
    return { start, end: end < start ? start : end };
  }
  const length =
    (daysBetween(dayPart(start), dayPart(event.end)) + days) * A_DAY +
    minutesOf(event.end) -
    minutesOf(start) +
    minutes;
  const to = minutesOf(start) + Math.max(length, SNAP);
  return {
    start,
    end: atMinutes(addDays(dayPart(start), Math.floor(to / A_DAY)), to % A_DAY),
  };
}

type Where = { view: ScheduleView; isRtl: boolean; isWhole: boolean };

/**
 * What an arrow key does to an event: a day to the side; up and down a week in the month, a quarter
 * of an hour among the hours, and nothing for whole days above the hours.
 */
export function stepForKey(key: string, { view, isRtl, isWhole }: Where): Step | undefined {
  const aside = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1 }[key];
  if (aside !== undefined) return { days: aside, minutes: 0 };
  const down = { ArrowUp: -1, ArrowDown: 1 }[key];
  if (down === undefined) return undefined;
  if (view === 'month') return { days: down * 7, minutes: 0 };
  return isWhole ? undefined : { days: 0, minutes: down * SNAP };
}

/**
 * What an arrow key does to the end of an event: a day to the side for whole days, a quarter of an
 * hour up and down among the hours.
 */
export function stretchForKey(key: string, { view, isRtl, isWhole }: Where): Step | undefined {
  if (isWhole) {
    const aside = { ArrowLeft: isRtl ? 1 : -1, ArrowRight: isRtl ? -1 : 1 }[key];
    return aside === undefined ? undefined : { days: aside, minutes: 0 };
  }
  const down = { ArrowUp: -1, ArrowDown: 1 }[key];
  return down === undefined || view === 'month' ? undefined : { days: 0, minutes: down * SNAP };
}

/** The minutes a pointer went down the hours, to the quarter of an hour. */
export function minutesFor(distance: number, height: number, shown: number): number {
  if (height <= 0) return 0;
  // `|| 0`: no minus zero
  return Math.round(((distance / height) * shown) / SNAP) * SNAP || 0;
}

export type DayBox = { day: string; left: number; right: number; top: number; bottom: number };

/** The day a pointer is over. None outside all of them. */
export const dayAt = (boxes: readonly DayBox[], x: number, y: number): string | undefined =>
  boxes.find((box) => box.left <= x && x < box.right && box.top <= y && y < box.bottom)?.day;

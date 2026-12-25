/**
 * The times of a schedule. A time is the text `2026-12-22T09:30`, as a clock on the wall shows it,
 * without a time zone; a whole day is `2026-12-22`. Comparing the texts compares the times.
 */
import { addMonths } from './calendars';
import { addDays, daysIntoWeek, type Weekday } from './dates';

export type Times = { start: string; end: string };

export type ScheduleView = 'month' | 'week' | 'day';

const A_DAY = 1440;
/** The least that is drawn of an event, and what a short one keeps free beside it. */
const LEAST = 30;

export const dayPart = (at: string): string => at.slice(0, 10);

/** Whole days have no time. */
export const isWholeDay = ({ start }: Times): boolean => !start.includes('T');

/** The minutes since midnight. */
export function minutesOf(at: string): number {
  const [hour = 0, minute = 0] = at.slice(11).split(':').map(Number);
  return hour * 60 + minute;
}

const two = (n: number): string => String(n).padStart(2, '0');
/** The time that many minutes into a day. All 1440 of them are midnight of the next day. */
export function atMinutes(day: string, minutes: number): string {
  if (minutes >= A_DAY) return `${addDays(day, 1)}T00:00`;
  return `${day}T${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}

/** The last day it is on. What ends at midnight is not on the day that begins then. */
export function lastDayOf(event: Times): string {
  const { start, end } = event;
  const last = dayPart(end);
  const isAtMidnight = !isWholeDay(event) && minutesOf(end) === 0 && last > dayPart(start);
  const day = isAtMidnight ? addDays(last, -1) : last;
  return day < dayPart(start) ? dayPart(start) : day;
}

const isOn = (event: Times, day: string): boolean =>
  dayPart(event.start) <= day && day <= lastDayOf(event);

/** Whether it lies across a day or more: whole days, and what goes past midnight. */
export const isLong = (event: Times): boolean =>
  isWholeDay(event) || lastDayOf(event) > dayPart(event.start);

/** The events of a day: the long ones first, then by their start. */
export function eventsOn<E extends Times>(events: readonly E[], day: string): E[] {
  return events
    .filter((event) => isOn(event, day))
    .toSorted((a, b) => {
      if (isLong(a) !== isLong(b)) return isLong(a) ? -1 : 1;
      return a.start < b.start ? -1 : Number(a.start > b.start);
    });
}

/** An event with a time, as much of it as is on one day, in minutes. */
export type Segment<E> = { event: E; from: number; to: number };

export function segmentsOn<E extends Times>(events: readonly E[], day: string): Segment<E>[] {
  return events
    .filter((event) => !isWholeDay(event) && isOn(event, day))
    .map((event) => {
      const from = dayPart(event.start) < day ? 0 : minutesOf(event.start);
      const to = dayPart(event.end) > day ? A_DAY : minutesOf(event.end);
      return { event, from, to: Math.max(to, from) };
    });
}

/** A segment beside those of the same time: its lane, and how many lanes share the width. */
export type Laid<E> = Segment<E> & { lane: number; lanes: number };

/**
 * Puts what overlaps side by side. Each goes into the first lane that is free at its start; all
 * that hang together, one over the next, share the width in as many lanes as they needed.
 */
export function inLanes<E>(segments: readonly Segment<E>[]): Laid<E>[] {
  const sorted = segments.toSorted((a, b) => a.from - b.from || b.to - a.to);
  const laid: Laid<E>[] = [];
  let group: (Segment<E> & { lane: number })[] = [];
  let ends: number[] = [];
  const close = (): void => {
    laid.push(...group.map((segment) => ({ ...segment, lanes: ends.length })));
    group = [];
    ends = [];
  };
  sorted.forEach((segment) => {
    if (ends.every((end) => end <= segment.from)) close();
    const free = ends.findIndex((end) => end <= segment.from);
    const lane = free === -1 ? ends.length : free;
    ends[lane] = Math.max(segment.to, segment.from + LEAST);
    group.push({ ...segment, lane });
  });
  close();
  return laid;
}

/** The hours to show: those asked for, and more where an event is before or after them. */
export function hoursFor(
  segments: readonly Segment<unknown>[],
  [first, last]: readonly [number, number],
): [number, number] {
  const from = Math.min(first, ...segments.map((segment) => Math.floor(segment.from / 60)));
  const to = Math.max(last, ...segments.map((segment) => Math.ceil(segment.to / 60)));
  const start = Math.max(0, Math.min(from, 23));
  return [start, Math.min(24, Math.max(to, start + 1))];
}

/** Where a segment is drawn between the hours, in percent, and never shorter than half an hour. */
export function boxOf(
  { from, to }: Segment<unknown>,
  [first, last]: readonly [number, number],
): { top: number; height: number } {
  const all = (last - first) * 60;
  const start = Math.min(from, last * 60 - LEAST);
  const length = Math.max(to - start, LEAST);
  return { top: ((start - first * 60) / all) * 100, height: (length / all) * 100 };
}

/** The half hour at a share (0 to 1) of the way down the hours, in minutes since midnight. */
export function slotAt(share: number, [first, last]: readonly [number, number]): number {
  const minutes = first * 60 + Math.min(Math.max(share, 0), 1) * (last - first) * 60;
  return Math.min(Math.floor(minutes / LEAST) * LEAST, last * 60 - LEAST);
}

/** The days of the week of a day, or the day alone. */
export function daysShown(view: 'week' | 'day', day: string, weekStart: Weekday): string[] {
  if (view === 'day') return [day];
  const first = addDays(day, -daysIntoWeek(day, weekStart));
  return Array.from({ length: 7 }, (_day, i) => addDays(first, i));
}

/** The day to show after a step on or back: a month, a week or a day away. */
export function stepped(view: ScheduleView, day: string, by: 1 | -1, calendar?: string): string {
  if (view === 'month') return addMonths(day, by, calendar);
  return addDays(day, view === 'week' ? by * 7 : by);
}

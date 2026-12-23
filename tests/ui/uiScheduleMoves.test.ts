/** Where an event of a schedule goes when it is moved. */
import { describe, expect, test } from 'bun:test';

import {
  dayAt,
  daysBetween,
  minutesFor,
  shifted,
  stepForKey,
} from '../../packages/ui/jsx/lib/scheduleMoves';

describe('moving an event', () => {
  test('it goes days and minutes on and stays as long as it was', () => {
    const standup = { start: '2026-12-22T09:30', end: '2026-12-22T10:00' };
    expect(shifted(standup, { days: 1, minutes: 15 })).toEqual({
      start: '2026-12-23T09:45',
      end: '2026-12-23T10:15',
    });
    expect(shifted(standup, { days: -22, minutes: -30 })).toEqual({
      start: '2026-11-30T09:00',
      end: '2026-11-30T09:30',
    });
    const night = { start: '2026-12-31T23:00', end: '2027-01-01T01:00' };
    expect(shifted(night, { days: 1, minutes: 0 })).toEqual({
      start: '2027-01-01T23:00',
      end: '2027-01-02T01:00',
    });
    expect(shifted(night, { days: 0, minutes: -60 })).toEqual({
      start: '2026-12-31T22:00',
      end: '2027-01-01T00:00',
    });
  });
  test('minutes do not take the start to another day', () => {
    const early = { start: '2026-12-22T00:10', end: '2026-12-22T01:00' };
    expect(shifted(early, { days: 0, minutes: -15 }).start).toBe('2026-12-22T00:00');
    const late = { start: '2026-12-22T23:40', end: '2026-12-23T00:10' };
    expect(shifted(late, { days: 0, minutes: 15 })).toEqual({
      start: '2026-12-22T23:45',
      end: '2026-12-23T00:15',
    });
    const last = { start: '2026-12-22T23:50', end: '2026-12-22T23:55' };
    expect(shifted(last, { days: 0, minutes: 15 })).toEqual(last);
  });
  test('whole days move by days only', () => {
    const holiday = { start: '2026-12-24', end: '2026-12-25' };
    expect(shifted(holiday, { days: 7, minutes: 45 })).toEqual({
      start: '2026-12-31',
      end: '2027-01-01',
    });
  });
  test('the arrows are a day to the side, and a week or a quarter of an hour up and down', () => {
    const week = { view: 'week', isRtl: false, isWhole: false } as const;
    expect(stepForKey('ArrowLeft', week)).toEqual({ days: -1, minutes: 0 });
    expect(stepForKey('ArrowRight', week)).toEqual({ days: 1, minutes: 0 });
    expect(stepForKey('ArrowRight', { ...week, isRtl: true })).toEqual({ days: -1, minutes: 0 });
    expect(stepForKey('ArrowLeft', { ...week, isRtl: true })).toEqual({ days: 1, minutes: 0 });
    expect(stepForKey('ArrowUp', week)).toEqual({ days: 0, minutes: -15 });
    expect(stepForKey('ArrowDown', { ...week, view: 'day' })).toEqual({ days: 0, minutes: 15 });
    expect(stepForKey('ArrowDown', { ...week, isWhole: true })).toBeUndefined();
    expect(stepForKey('ArrowUp', { ...week, view: 'month' })).toEqual({ days: -7, minutes: 0 });
    expect(stepForKey('ArrowDown', { view: 'month', isRtl: false, isWhole: true })).toEqual({
      days: 7,
      minutes: 0,
    });
    expect(stepForKey('Enter', week)).toBeUndefined();
  });
  test('a pointer moves it by quarters of an hour, and to the day it is over', () => {
    // Ten hours are 600 pixels high: a pixel is a minute
    expect(minutesFor(50, 600, 600)).toBe(45);
    expect(minutesFor(-7, 600, 600)).toBe(0);
    expect(minutesFor(-8, 600, 600)).toBe(-15);
    expect(minutesFor(100, 300, 600)).toBe(195);
    expect(minutesFor(100, 0, 600)).toBe(0);
    expect(daysBetween('2026-12-22', '2027-01-02')).toBe(11);
    expect(daysBetween('2026-03-30', '2026-03-28')).toBe(-2);
    const boxes = [
      { day: '2026-12-22', left: 0, right: 100, top: 0, bottom: 50 },
      { day: '2026-12-23', left: 100, right: 200, top: 0, bottom: 50 },
      { day: '2026-12-29', left: 0, right: 100, top: 50, bottom: 100 },
    ];
    expect(dayAt(boxes, 99, 10)).toBe('2026-12-22');
    expect(dayAt(boxes, 100, 49)).toBe('2026-12-23');
    expect(dayAt(boxes, 5, 50)).toBe('2026-12-29');
    expect(dayAt(boxes, 150, 60)).toBeUndefined();
    expect(dayAt(boxes, -1, 10)).toBeUndefined();
  });
});

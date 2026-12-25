/** The times of a schedule: days, hours, and events side by side. */
import { describe, expect, test } from 'bun:test';

import {
  boxOf,
  daysShown,
  eventsOn,
  hoursFor,
  inLanes,
  segmentsOn,
  slotAt,
  stepped,
  atMinutes,
  dayPart,
  isLong,
  isWholeDay,
  lastDayOf,
  minutesOf,
} from '../../../packages/ui/jsx/lib/scheduleTimes';

type Event = { id: string; title: string; start: string; end: string };
const event = (id: string, start: string, end: string): Event => ({ id, title: id, start, end });
const ids = (events: readonly { id: string }[]) => events.map(({ id }) => id).join(' ');

describe('the times of events', () => {
  test('a time is minutes into its day, and back', () => {
    expect(minutesOf('2026-12-22T09:30')).toBe(570);
    expect(minutesOf('2026-12-22')).toBe(0);
    expect(dayPart('2026-12-22T09:30')).toBe('2026-12-22');
    expect(atMinutes('2026-12-22', 570)).toBe('2026-12-22T09:30');
    expect(atMinutes('2026-12-22', 5)).toBe('2026-12-22T00:05');
    expect(atMinutes('2026-12-31', 1440)).toBe('2027-01-01T00:00');
  });
  test('whole days have no time, and are long, as is what goes past midnight', () => {
    const whole = event('a', '2026-12-22', '2026-12-22');
    const short = event('b', '2026-12-22T09:00', '2026-12-22T10:00');
    const night = event('c', '2026-12-22T22:00', '2026-12-23T02:00');
    expect([whole, short, night].map(isWholeDay)).toEqual([true, false, false]);
    expect([whole, short, night].map(isLong)).toEqual([true, false, true]);
  });
  test('the last day is that of the end; midnight belongs to the day before', () => {
    expect(lastDayOf(event('a', '2026-12-22', '2026-12-24'))).toBe('2026-12-24');
    expect(lastDayOf(event('a', '2026-12-22T22:00', '2026-12-23T00:00'))).toBe('2026-12-22');
    expect(lastDayOf(event('a', '2026-12-22T22:00', '2026-12-24T00:00'))).toBe('2026-12-23');
    expect(lastDayOf(event('a', '2026-12-22T00:00', '2026-12-22T00:00'))).toBe('2026-12-22');
  });
  test('an end before the start is the day of the start', () => {
    expect(lastDayOf(event('a', '2026-12-22', '2026-12-20'))).toBe('2026-12-22');
  });
});

describe('the events of a day', () => {
  const events = [
    event('late', '2026-12-22T15:00', '2026-12-22T16:00'),
    event('early', '2026-12-22T09:00', '2026-12-22T10:00'),
    event('trip', '2026-12-21', '2026-12-23'),
    event('night', '2026-12-22T23:00', '2026-12-23T01:00'),
    event('twin', '2026-12-22T09:00', '2026-12-22T09:30'),
    event('other', '2026-12-24T09:00', '2026-12-24T10:00'),
  ];
  test('are those that touch it: the long ones first, then by their start, as given where the same', () => {
    expect(ids(eventsOn(events, '2026-12-22'))).toBe('trip night early twin late');
    expect(ids(eventsOn(events, '2026-12-23'))).toBe('trip night');
    expect(ids(eventsOn(events, '2026-12-25'))).toBe('');
  });
  test('those with a time are cut at midnight', () => {
    const segments = segmentsOn(events, '2026-12-22');
    expect(segments.map(({ event: { id }, from, to }) => [id, from, to])).toEqual([
      ['late', 900, 960],
      ['early', 540, 600],
      ['night', 1380, 1440],
      ['twin', 540, 570],
    ]);
    expect(
      segmentsOn(events, '2026-12-23').map(({ event: { id }, from, to }) => [id, from, to]),
    ).toEqual([['night', 0, 60]]);
  });
  test('an end before the start has no length', () => {
    const [segment] = segmentsOn(
      [event('a', '2026-12-22T10:00', '2026-12-22T09:00')],
      '2026-12-22',
    );
    expect([segment?.from, segment?.to]).toEqual([600, 600]);
  });
});

describe('events of the same time', () => {
  const at = (id: string, from: number, to: number) => ({ event: id, from, to });
  const lanes = (segments: { event: string; from: number; to: number }[]) =>
    Object.fromEntries(
      inLanes(segments).map(({ event: id, lane, lanes: of }) => [id, `${lane}/${of}`]),
    );
  test('alone, each has the whole width', () => {
    expect(lanes([at('a', 540, 600), at('b', 600, 660)])).toEqual({ a: '0/1', b: '0/1' });
  });
  test('side by side, the earlier and then the longer one first', () => {
    expect(lanes([at('short', 600, 630), at('long', 600, 690), at('first', 570, 620)])).toEqual({
      first: '0/3',
      long: '1/3',
      short: '2/3',
    });
  });
  test('a lane that is free again is taken, and all that hang together share the width', () => {
    expect(
      lanes([at('a', 540, 660), at('b', 540, 600), at('c', 600, 720), at('d', 780, 840)]),
    ).toEqual({ a: '0/2', b: '1/2', c: '1/2', d: '0/1' });
  });
  test('a short one keeps half an hour free beside it', () => {
    expect(lanes([at('a', 540, 545), at('b', 560, 600)])).toEqual({ a: '0/2', b: '1/2' });
    expect(lanes([at('a', 540, 545), at('b', 570, 600)])).toEqual({ a: '0/1', b: '0/1' });
  });
  test('none are none', () => {
    expect(inLanes([])).toEqual([]);
  });
});

describe('the hours that show', () => {
  const at = (from: number, to: number) => ({ event: 0, from, to });
  test('are those asked for, and more where an event is outside them', () => {
    expect(hoursFor([], [8, 18])).toEqual([8, 18]);
    expect(hoursFor([at(390, 420), at(1020, 1150)], [8, 18])).toEqual([6, 20]);
    expect(hoursFor([at(0, 1440)], [8, 18])).toEqual([0, 24]);
  });
  test('are an hour at least, within the day', () => {
    expect(hoursFor([], [30, 40])).toEqual([23, 24]);
    expect(hoursFor([], [-3, -1])).toEqual([0, 1]);
    expect(hoursFor([], [10, 10])).toEqual([10, 11]);
  });
  test('a segment is drawn at its share of them, half an hour high at least, and inside them', () => {
    expect(boxOf(at(600, 720), [8, 18])).toEqual({ top: 20, height: 20 });
    expect(boxOf(at(600, 600), [8, 18])).toEqual({ top: 20, height: 5 });
    expect(boxOf(at(1080, 1080), [8, 18])).toEqual({ top: 95, height: 5 });
  });
  test('the half hour at a place', () => {
    expect(slotAt(0, [8, 18])).toBe(480);
    expect(slotAt(0.26, [8, 18])).toBe(630);
    expect(slotAt(1, [8, 18])).toBe(1050);
    expect(slotAt(-1, [8, 18])).toBe(480);
    expect(slotAt(7, [8, 18])).toBe(1050);
  });
});

describe('the days that show', () => {
  test('a week begins with its first day; a day is alone', () => {
    expect(daysShown('week', '2026-12-22', 0)).toEqual([
      '2026-12-20',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
    ]);
    expect(daysShown('week', '2026-12-22', 1)[0]).toBe('2026-12-21');
    expect(daysShown('week', '2026-12-20', 1)[0]).toBe('2026-12-14');
    expect(daysShown('day', '2026-12-22', 1)).toEqual(['2026-12-22']);
  });
  test('a step is a month, a week or a day', () => {
    expect(stepped('month', '2026-12-31', 1)).toBe('2027-01-31');
    expect(stepped('month', '2026-03-31', -1)).toBe('2026-02-28');
    expect(stepped('week', '2026-12-22', 1)).toBe('2026-12-29');
    expect(stepped('week', '2026-12-22', -1)).toBe('2026-12-15');
    expect(stepped('day', '2026-12-31', 1)).toBe('2027-01-01');
  });
});

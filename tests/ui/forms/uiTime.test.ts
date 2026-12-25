/** How Soroe UI keeps and writes the time of a stopwatch, a timer and a clock, without a page. */
import { describe, expect, test } from 'bun:test';

import {
  handAngles,
  pointAt,
  spokenUnits,
  timeOfDay,
  unitName,
  untilParts,
  zoneOf,
} from '../../../packages/ui/jsx/lib/clockParts';
import {
  elapsedAt,
  formatElapsed,
  IDLE,
  lapped,
  lapTimes,
  markOf,
  originOf,
  paused,
  remainingAt,
  secondsLeft,
  started,
} from '../../../packages/ui/jsx/lib/elapsed';
import { untilNext } from '../../../packages/ui/jsx/lib/ticks';
import { en, ja, zhHans } from '../../../packages/ui/jsx/lib/words';

describe('the time of a stopwatch', () => {
  test('is the stretches it ran, without the pauses', () => {
    const once = paused(started(IDLE, 1000), 4000);
    const again = started(once, 9000);
    expect([elapsedAt(once, 99_000), elapsedAt(again, 9500)]).toEqual([3000, 3500]);
    expect(started(again, 9900)).toBe(again);
    expect(paused(once, 9900)).toBe(once);
  });
  test('loses nothing when the clock of the device is set back while it runs', () => {
    expect(elapsedAt(started(IDLE, 5000), 2000)).toBe(0);
    expect(elapsedAt({ before: 700, since: 5000, laps: [] }, 2000)).toBe(700);
  });
  test('has laps that say how long each one took', () => {
    const run = lapped(lapped(started(IDLE, 1000), 2500), 3000);
    expect(lapTimes(run.laps)).toEqual([1500, 500]);
    expect(lapTimes([])).toEqual([]);
  });
  test('ticks on its own whole seconds', () => {
    const run = started(paused(started(IDLE, 1000), 1300), 5000);
    expect(originOf(run)).toBe(4700);
    expect(originOf(IDLE)).toBe(0);
    expect(untilNext(5000, 1000, originOf(run))).toBe(700);
  });
  test('is written with the digits asked for, and never rounded up', () => {
    expect([
      formatElapsed(0),
      formatElapsed(65_329),
      formatElapsed(65_999, 'tenth'),
      formatElapsed(65_999, 'second'),
      formatElapsed(3_600_000, 'tenth'),
      formatElapsed(-5),
    ]).toEqual(['0:00.00', '1:05.32', '1:05.9', '1:05', '1:00:00.0', '0:00.00']);
  });
});

describe('what is left of a timer', () => {
  test('goes down to zero and stays there', () => {
    const run = started(IDLE, 1000);
    expect([remainingAt(run, 5000, 2500), remainingAt(run, 5000, 99_000)]).toEqual([3500, 0]);
    expect(remainingAt(IDLE, 5000, 99_000)).toBe(5000);
  });
  test('is shown rounded up, so that zero means the time is up', () => {
    expect([1, 999, 1000, 1001, 0].map(secondsLeft)).toEqual([1, 1, 1, 2, 0]);
  });
  test('is said at the marks below its whole time, the last one passed', () => {
    const FIVE = 300_000;
    expect([
      markOf(FIVE, FIVE),
      markOf(60_001, FIVE),
      markOf(60_000, FIVE),
      markOf(31_000, FIVE),
      markOf(30_000, FIVE),
      markOf(9000, FIVE),
      markOf(0, FIVE),
    ]).toEqual([undefined, undefined, 60, 60, 30, 10, 10]);
    expect(markOf(10_000, 10_000)).toBeUndefined();
    expect(markOf(590_000, 3_600_000)).toBe(600);
  });
});

describe('the next tick', () => {
  test('falls on a multiple of the step after its origin, and is never now', () => {
    expect([
      untilNext(1000, 1000, 0),
      untilNext(1001, 1000, 0),
      untilNext(1999, 1000, 0),
      untilNext(1250, 1000, 300),
      untilNext(100, 1000, 300),
    ]).toEqual([1000, 999, 1, 50, 200]);
  });
});

describe('a clock', () => {
  const MOMENT = Date.UTC(2026, 11, 24, 1, 23, 45);
  test('reads the time of day of a time zone', () => {
    expect(timeOfDay(MOMENT, 'Asia/Tokyo')).toEqual({ hours: 10, minutes: 23, seconds: 45 });
    expect(timeOfDay(MOMENT, 'America/Los_Angeles').hours).toBe(17);
    expect(timeOfDay(Date.UTC(2026, 0, 1, 0, 0, 0), 'UTC')).toEqual({
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
  test('takes a zone it does not know as the zone of the device', () => {
    expect(zoneOf('Mars/Olympus')).toBeUndefined();
    expect(zoneOf(undefined)).toBeUndefined();
    expect(zoneOf('asia/tokyo')).toBe('Asia/Tokyo');
    expect(timeOfDay(MOMENT, 'Mars/Olympus')).toEqual(timeOfDay(MOMENT, undefined));
  });
  test('points its hands, the minute hand between two minutes only with seconds', () => {
    const time = { hours: 15, minutes: 30, seconds: 30 };
    expect(handAngles(time, true)).toEqual({ hour: 105.25, minute: 183, second: 180 });
    expect(handAngles(time, false)).toEqual({ hour: 105, minute: 180, second: 180 });
    expect(handAngles({ hours: 0, minutes: 0, seconds: 0 }, true).hour).toBe(0);
  });
  test('writes the end of a hand the same on a server and in a browser', () => {
    expect([pointAt(0, 40), pointAt(90, 40), pointAt(180, 40), pointAt(270, 40)]).toEqual([
      { x: '50.00', y: '10.00' },
      { x: '90.00', y: '50.00' },
      { x: '50.00', y: '90.00' },
      { x: '10.00', y: '50.00' },
    ]);
  });
});

describe('a countdown', () => {
  test('splits what is left, rounded up, and is all zero after the moment', () => {
    expect(untilParts(90_061_000, 0)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 });
    expect(untilParts(500, 0).seconds).toBe(1);
    expect(untilParts(0, 500)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
  test('names its units in the language', () => {
    expect([unitName(1, 'day', 'en'), unitName(3, 'day', 'en'), unitName(3, 'hour', 'ja')]).toEqual(
      ['day', 'days', '時間'],
    );
    expect(
      spokenUnits(
        [
          [3, 'day'],
          [1, 'hour'],
        ],
        'en',
      ),
    ).toBe('3 days, 1 hour');
  });
});

describe('the words of a stopwatch and a timer', () => {
  test('are there in English, Japanese and Chinese', () => {
    expect([en, ja, zhHans].map((words) => words.lapOf(3))).toEqual([
      'Lap 3',
      'ラップ 3',
      '计次 3',
    ]);
    expect([en, ja, zhHans].map((words) => words.timeLeft('X'))).toEqual([
      'X left',
      '残り X',
      '还剩 X',
    ]);
    expect([en, ja, zhHans].map((words) => words.addTime('X'))).toEqual([
      'Add X',
      'X 延長',
      '增加 X',
    ]);
    expect([en.timeUp, ja.timeUp, zhHans.timeUp]).toEqual([
      'Time is up',
      '時間になりました',
      '时间到',
    ]);
  });
});

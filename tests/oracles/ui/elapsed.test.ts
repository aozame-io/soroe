/**
 * The time of a stopwatch in Soroe UI (packages/ui/jsx/lib/elapsed.ts) is never counted in ticks: it
 * is worked out from the moments it was started and paused.
 *
 *   start at 1000, pause at 4000, start at 9000, read at 9500  → 3500 ms
 *   laps at 2000 and 3000 after a start at 1000                → laps of 1000 and 1000
 *   formatElapsed(65_320)                                      → '1:05.32'
 *
 * Whatever is pressed and whenever, the time is the sum of the stretches between a start and the next
 * pause (or the reading), a press that changes nothing (start while it runs, pause while it stands)
 * changes nothing, the laps add up to the time of the last lap, and the written time reads back as the
 * time cut to the digits that are shown.
 *
 * Not covered: a clock of the device that is set back while it runs (tests/ui/forms/uiTime.test.ts).
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, type Arbitrary } from 'fast-check';

import {
  elapsedAt,
  formatElapsed,
  IDLE,
  lapped,
  lapTimes,
  paused,
  started,
  type Precision,
  type Run,
} from '../../../packages/ui/jsx/lib/elapsed';
import { oracle } from '../oracle';

type Press = { what: 'start' | 'pause' | 'lap'; after: number };
type Asked = { presses: Press[]; readAfter: number };

const asked: Arbitrary<Asked> = record({
  presses: array(
    record({
      what: constantFrom('start', 'pause', 'lap'),
      after: integer({ min: 0, max: 100_000 }),
    }),
    { maxLength: 30 },
  ),
  readAfter: integer({ min: 0, max: 100_000 }),
});

const press = (run: Run, what: Press['what'], at: number): Run => {
  if (what === 'start') return started(run, at);
  return what === 'pause' ? paused(run, at) : lapped(run, at);
};

oracle<Asked>({
  law: 'for every order of presses, the time of a stopwatch is the sum of the stretches it ran, and its laps add up to the time of the last lap',
  authority:
    'docs/ui/components/time.md ("How the time is kept") and the comment at the top of packages/ui/jsx/lib/elapsed.ts',
  inputs: asked,
  edges: [
    { presses: [], readAfter: 5 },
    { presses: [{ what: 'pause', after: 3 }], readAfter: 5 },
    { presses: [{ what: 'lap', after: 3 }], readAfter: 5 },
    { presses: [{ what: 'start', after: 0 }], readAfter: 0 },
    {
      presses: [
        { what: 'start', after: 1 },
        { what: 'start', after: 10 },
      ],
      readAfter: 5,
    },
    {
      presses: [
        { what: 'start', after: 1 },
        { what: 'pause', after: 3000 },
        { what: 'pause', after: 7 },
        { what: 'start', after: 5000 },
        { what: 'lap', after: 0 },
        { what: 'lap', after: 500 },
      ],
      readAfter: 0,
    },
  ],
  check: async ({ presses, readAfter }) => {
    // Worked out here without the code: the stretches between a start and what ends it
    let at = 1_700_000_000_000;
    let since: number | undefined;
    let ran = 0;
    let lastLap = 0;
    let lapCount = 0;
    let run = IDLE;
    for (const { what, after } of presses) {
      at += after;
      run = press(run, what, at);
      if (what === 'start') since ??= at;
      if (what === 'pause' && since !== undefined) {
        ran += at - since;
        since = undefined;
      }
      if (what === 'lap') {
        lastLap = ran + (since === undefined ? 0 : at - since);
        lapCount += 1;
      }
    }
    at += readAfter;
    const expected = ran + (since === undefined ? 0 : at - since);
    expect(elapsedAt(run, at)).toBe(expected);
    expect(run.since === undefined).toBe(since === undefined);
    const laps = lapTimes(run.laps);
    expect(laps).toHaveLength(lapCount);
    expect(laps.every((lap) => lap >= 0)).toBe(true);
    expect(laps.reduce((sum, lap) => sum + lap, 0)).toBe(lastLap);
  },
});

type Written = { ms: number; precision: Precision };

const STEP: Record<Precision, number> = { second: 1000, tenth: 100, centisecond: 10 };

/** The milliseconds that the written time stands for. */
function read(written: string): number {
  const [clock = '', part = ''] = written.split('.');
  const seconds = clock.split(':').reduce((sum, digits) => sum * 60 + Number(digits), 0);
  return seconds * 1000 + (part === '' ? 0 : Number(part) * 10 ** (3 - part.length));
}

oracle<Written>({
  law: 'for every time of a stopwatch, the written time reads back as the time cut to the digits that are shown, never more',
  authority:
    'docs/ui/components/time.md ("Stopwatch") and the comment on formatElapsed in packages/ui/jsx/lib/elapsed.ts',
  inputs: record({
    ms: integer({ min: 0, max: 400_000_000 }),
    precision: constantFrom<Precision>('second', 'tenth', 'centisecond'),
  }),
  edges: [
    { ms: 0, precision: 'centisecond' },
    { ms: 9, precision: 'centisecond' },
    { ms: 999, precision: 'second' },
    { ms: 999, precision: 'tenth' },
    { ms: 999, precision: 'centisecond' },
    { ms: 59_999, precision: 'centisecond' },
    { ms: 60_000, precision: 'tenth' },
    { ms: 3_599_999, precision: 'centisecond' },
    { ms: 3_600_000, precision: 'second' },
  ],
  check: async ({ ms, precision }) => {
    const written = formatElapsed(ms, precision);
    const digits = { second: '', tenth: String.raw`\.\d`, centisecond: String.raw`\.\d\d` }[
      precision
    ];
    expect(written).toMatch(
      new RegExp(String.raw`^(?:\d+:[0-5]\d|\d{1,2}):[0-5]\d${digits}$`, 'u'),
    );
    expect(read(written)).toBe(Math.floor(ms / STEP[precision]) * STEP[precision]);
  },
});

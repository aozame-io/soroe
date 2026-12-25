/**
 * `formatTime` of Soroe UI writes a time in seconds as a player shows it.
 *
 *   formatTime(65)        → '1:05'
 *   formatTime(3725)      → '1:02:05'
 *   formatTime(65, 3725)  → '0:01:05': as wide as the length it is a part of
 *   formatTime(-30)       → '-0:30': what is left
 *
 * Whatever the time is, reading the digits back gives the whole seconds again, minutes and seconds
 * have two digits wherever something stands before them, and the hours are there exactly when the
 * time or the length it belongs to has an hour.
 *
 * Not covered: times that are not numbers (their sign is in tests/ui/media/uiMedia.test.ts).
 */
import { expect } from 'bun:test';

import { double, integer, oneof, record, type Arbitrary } from 'fast-check';

import { formatTime } from '../../../packages/ui/jsx/lib/mediaTime';
import { oracle } from '../oracle';

type Asked = { seconds: number; of: number };

const HOUR = 3600;
const seconds = oneof(
  integer({ min: -400_000, max: 400_000 }),
  double({ min: -5000, max: 5000, noNaN: true }),
);
const asked: Arbitrary<Asked> = record({
  seconds,
  of: oneof(integer({ min: 0, max: 20_000 }), seconds),
});

/** The seconds that the written time stands for, without its sign. */
function read(written: string): number {
  return written
    .replace('-', '')
    .split(':')
    .reduce((sum, part) => sum * 60 + Number(part), 0);
}

oracle<Asked>({
  law: 'for every time and length, the written time reads back as its whole seconds, in two digits after the first part, with hours exactly when one of the two has an hour',
  authority:
    'docs/ui/components/playback.md ("Times") and the comment on formatTime in packages/ui/jsx/lib/mediaTime.ts',
  inputs: asked,
  edges: [
    { seconds: 0, of: 0 },
    { seconds: 59.999, of: 0 },
    { seconds: 60, of: 0 },
    { seconds: 3599, of: 0 },
    { seconds: 3600, of: 0 },
    { seconds: 65, of: 3600 },
    { seconds: 65, of: 3599.5 },
    { seconds: -0.5, of: 0 },
    { seconds: -1, of: 0 },
    { seconds: -3600, of: 0 },
    { seconds: 5, of: -7200 },
    { seconds: 359_999, of: 0 },
  ],
  check: async (input) => {
    const written = formatTime(input.seconds, input.of);
    const whole = Math.floor(Math.abs(input.seconds));
    expect(written).toMatch(/^-?(?:\d+:[0-5]\d|\d{1,2}):[0-5]\d$/u);
    expect(read(written)).toBe(whole);
    expect(written.startsWith('-')).toBe(input.seconds < 0 && whole > 0);
    const hasHour = whole >= HOUR || Math.abs(input.of) >= HOUR;
    expect(written.split(':')).toHaveLength(hasHour ? 3 : 2);
  },
});

/**
 * `Countdown` of Soroe UI splits what is left until a moment into days, hours, minutes and seconds
 * (`untilParts` in packages/ui/jsx/lib/clockParts.ts).
 *
 *   90 061 000 ms before the moment  → 1 day, 1 hour, 1 minute, 1 second
 *   500 ms before                    → 1 second: rounded up, so that zero means it has come
 *   at or after the moment           → all zero
 *
 * Whatever the two moments are, the parts put together are the seconds that are left, rounded up, and
 * each part stays below the next unit.
 *
 * Not covered: how the units are named in a language (tests/ui/forms/uiClock.test.ts).
 */
import { expect } from 'bun:test';

import { integer, record } from 'fast-check';

import { untilParts } from '../../../packages/ui/jsx/lib/clockParts';
import { oracle } from '../oracle';

type Asked = { now: number; ahead: number };

oracle<Asked>({
  law: 'for every two moments, the parts of a countdown put together are the seconds left, rounded up, and none goes below zero',
  authority:
    'docs/ui/components/time.md ("Countdown") and the comment on untilParts in packages/ui/jsx/lib/clockParts.ts',
  inputs: record({
    now: integer({ min: 0, max: 4_000_000_000_000 }),
    ahead: integer({ min: -10_000_000, max: 40_000_000_000 }),
  }),
  edges: [
    { now: 0, ahead: 0 },
    { now: 5, ahead: -1 },
    { now: 5, ahead: 1 },
    { now: 5, ahead: 999 },
    { now: 5, ahead: 1000 },
    { now: 5, ahead: 1001 },
    { now: 5, ahead: 59_999 },
    { now: 5, ahead: 86_399_001 },
    { now: 5, ahead: 86_400_000 },
    { now: 5, ahead: 90_061_000 },
  ],
  check: async ({ now, ahead }) => {
    const { days, hours, minutes, seconds } = untilParts(now + ahead, now);
    // BigInt, so that the sum is not worked out the way the code does it
    const left = ahead <= 0 ? 0n : (BigInt(ahead) + 999n) / 1000n;
    const together =
      BigInt(days) * 86_400n + BigInt(hours) * 3600n + BigInt(minutes) * 60n + BigInt(seconds);
    expect(together).toBe(left);
    expect(hours).toBeWithin(0, 24);
    expect(minutes).toBeWithin(0, 60);
    expect(seconds).toBeWithin(0, 60);
    expect(days).toBeGreaterThanOrEqual(0);
  },
});

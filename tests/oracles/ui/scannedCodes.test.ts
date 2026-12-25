/**
 * What counts as a new code when Soroe UI reads codes from a camera without end (`codeWatch` in
 * packages/ui/jsx/lib/scan.ts).
 *
 *   A in sight at 0, 100 and 200 ms               → A counts once
 *   A and B in sight, the nearer one changes      → A counts once, B counts once
 *   A at 0 ms, nothing at 1000 ms, A at 2000 ms   → A counts twice
 *
 * Whatever is in sight and whichever is nearest to the middle, a code counts once for each stay in
 * sight: at the first look that has it nearest to the middle. A stay ends when the code is missing
 * for 2 seconds. A kind that is easily misread needs the look before to have seen it too.
 *
 * Not covered: which codes show and which is nearest (`inSight`, tests/ui/media/uiScan.test.ts).
 */
import { expect } from 'bun:test';

import { array, constantFrom, record, uniqueArray } from 'fast-check';

import { codeWatch } from '../../../packages/ui/jsx/lib/scan';
import { oracle } from '../oracle';

/** Upper case is a QR code, lower case an `itf`, which is easily misread. */
type Name = 'A' | 'B' | 'C' | 'x' | 'y';
const NAMES: readonly Name[] = ['A', 'B', 'C', 'x', 'y'];
/** What was in sight, the nearest to the middle first, and how long after the look before. */
type Look = { after: number; seen: Name[] };

const isWeak = (name: Name): boolean => name === 'x' || name === 'y';

/** The looks at which this code counts, from all looks at once: its stays first, then one look of each. */
function countsOf(name: Name, looks: readonly Look[]): number[] {
  const times = looks.map((_, index) =>
    looks.slice(0, index + 1).reduce((sum, { after }) => sum + after, 0),
  );
  const stays: number[][] = [];
  looks
    .flatMap(({ seen }, at) => (seen.includes(name) ? [at] : []))
    .forEach((index) => {
      const stay = stays.at(-1);
      const last = stay?.at(-1);
      const isSameStay =
        last !== undefined &&
        (last === index - 1 || (times[index] ?? 0) - (times[last] ?? 0) < 2000);
      if (isSameStay) stay?.push(index);
      else stays.push([index]);
    });
  return stays.flatMap((stay) =>
    stay
      .filter((at) => looks[at]?.seen[0] === name)
      .filter((at) => !isWeak(name) || looks[at - 1]?.seen.includes(name) === true)
      .slice(0, 1),
  );
}

oracle<Look[]>({
  law: 'for every run of looks, a code counts once for each stay in sight, whatever else is in sight',
  authority: 'docs/ui/components/camera.md ("CodeScanner", `continuous`)',
  inputs: array(
    record({
      after: constantFrom(100, 120, 700, 1999, 2000, 2500),
      seen: uniqueArray(constantFrom(...NAMES), { maxLength: 3 }),
    }),
    { maxLength: 30 },
  ),
  edges: [
    [],
    // The hand shakes between two codes
    Array.from({ length: 20 }, (_, index): Look => ({
      after: 120,
      seen: index % 2 === 0 ? ['A', 'B'] : ['B', 'A'],
    })),
    // Each look finds only one of the two
    Array.from({ length: 20 }, (_, index): Look => ({
      after: 120,
      seen: index % 2 === 0 ? ['A'] : ['B'],
    })),
    // Gone for just under 2 seconds, and for 2 seconds
    [
      { after: 0, seen: ['A'] },
      { after: 1000, seen: [] },
      { after: 999, seen: ['A'] },
      { after: 1000, seen: [] },
      { after: 1000, seen: ['A'] },
    ],
    // A slow reader: the code was never missing
    [
      { after: 0, seen: ['A'] },
      { after: 2500, seen: ['A'] },
    ],
  ],
  check: async (looks) => {
    const newOf = codeWatch();
    let now = 0;
    const counted = looks.map(({ after, seen }) => {
      now += after;
      const codes = seen.map((name) => ({
        rawValue: name,
        format: isWeak(name) ? 'itf' : 'qr_code',
      }));
      return newOf(codes, now)?.rawValue;
    });
    NAMES.forEach((name) => {
      const at = counted.flatMap((text, index) => (text === name ? [index] : []));
      expect(at).toEqual(countsOf(name, looks));
    });
  },
});

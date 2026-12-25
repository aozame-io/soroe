/**
 * The words of a song with their times (packages/ui/jsx/lib/lyrics.ts).
 *
 *   parseLyrics('[00:05.00]First\n[01:02.50]Second')  → [{ time: 5, text: 'First' }, { time: 62.5, text: 'Second' }]
 *   lineAt(lines, 30)                                  → 0: the first line is still the one sung
 *
 * Whatever the lines are and in whatever order the file has them: writing them as an `.lrc` file
 * and reading it gives the same lines in the order of their times, and at every time the line that
 * is sung is the last one that has begun.
 *
 * Not covered: files that are not `.lrc` (examples of what is left out are in tests/ui/media/uiLyrics.test.ts).
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, stringMatching, type Arbitrary } from 'fast-check';

import { lineAt, parseLyrics } from '../../../packages/ui/jsx/lib/lyrics';
import { oracle } from '../oracle';

type Asked = {
  /** Times in hundredths of a second, so that they are written exactly. */
  lines: { at: number; text: string }[];
  ends: '\n' | '\r\n';
  /** The time that is asked about, in hundredths too. */
  now: number;
};

const asked: Arbitrary<Asked> = record({
  lines: array(
    record({
      at: integer({ min: 0, max: 99 * 6000 + 5999 }),
      // No brackets and no line ends, and no space at the edges: those are not part of a line
      text: stringMatching(/^(?:[^\s[\]](?:[^[\]\r\n]{0,18}[^\s[\]])?)?$/u),
    }),
    { maxLength: 12 },
  ),
  ends: constantFrom('\n', '\r\n'),
  now: integer({ min: -100, max: 100 * 6000 }),
});

const two = (value: number): string => String(value).padStart(2, '0');
const stamp = (at: number): string =>
  `[${two(Math.floor(at / 6000))}:${two(Math.floor((at % 6000) / 100))}.${two(at % 100)}]`;

oracle<Asked>({
  law: 'for every list of timed lines, an .lrc file of them reads back as the same lines in the order of their times, and the line sung at a time is the last that has begun',
  authority:
    'docs/ui/components/music.md ("Lyrics") and the comments on parseLyrics and lineAt in packages/ui/jsx/lib/lyrics.ts',
  inputs: asked,
  edges: [
    { lines: [], ends: '\n', now: 0 },
    { lines: [{ at: 0, text: '' }], ends: '\n', now: 0 },
    { lines: [{ at: 500, text: 'One' }], ends: '\r\n', now: 499 },
    {
      lines: [
        { at: 6250, text: 'Later' },
        { at: 500, text: 'First' },
        { at: 500, text: 'Same time' },
      ],
      ends: '\n',
      now: 500,
    },
    { lines: [{ at: 99 * 6000 + 5999, text: 'End' }], ends: '\n', now: 100 * 6000 },
  ],
  check: async (input) => {
    await Promise.resolve();
    const file = input.lines.map((line) => stamp(line.at) + line.text).join(input.ends);
    const read = parseLyrics(file);
    // The same lines, by time. Lines of one time keep the order of the file
    const expected = input.lines
      .map((line, place) => ({ ...line, place }))
      .toSorted((a, b) => a.at - b.at || a.place - b.place);
    expect(read.map((line) => line.text)).toEqual(expected.map((line) => line.text));
    for (const [i, line] of read.entries())
      expect(line.time).toBeCloseTo((expected[i]?.at ?? 0) / 100, 6);
    // The last one that has begun, found by going through all of them
    let sung = -1;
    for (const [i, line] of expected.entries()) if (line.at <= input.now) sung = i;
    expect(lineAt(read, input.now / 100)).toBe(sung);
  },
});

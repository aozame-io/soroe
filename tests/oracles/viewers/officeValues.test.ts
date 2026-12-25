/**
 * The values of an Excel file stand in the viewer as they stand in Excel. Checked on the text a cell shows.
 *
 *   1.005 as 0.00        → 1.01, though the number in memory is a little below 1.005
 *   60 as yyyy-mm-dd     → 1900-02-29, a day that only Excel knows
 *   -0.1 as 0            → -0: a number below zero keeps its sign
 *
 * A format is a text of the file, so it can be anything, and a cell must never stop the viewer.
 *
 * The expected number is worked out in whole numbers from the decimal that was typed, and the expected
 * day is counted up from the first of January 1900, so neither goes through the code under test.
 *
 * Not covered: numbers of more than 15 digits, which Excel does not keep either.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, double, integer, record } from 'fast-check';

import { formatNumber } from '../../../packages/office/src/formats';
import { oracle } from '../oracle';

const shown = (value: number, code: string): string =>
  formatNumber(value, code, { locale: 'en', from1904: false }).text;

type Typed = {
  /** The digits as one whole number, and how many of them stand after the point. */
  digits: number;
  places: number;
  isNegative: boolean;
  /** How many decimals the format has. */
  decimals: number;
};

oracle<Typed>({
  law: 'for every number typed into a cell, a format with decimals shows it rounded half away from zero, with separators',
  authority: 'Excel: ROUND and the number formats work on the 15 digits that a cell keeps',
  inputs: record({
    digits: integer({ min: 0, max: 999_999_999_999 }),
    places: integer({ min: 0, max: 8 }),
    isNegative: boolean(),
    decimals: integer({ min: 0, max: 6 }),
  }),
  edges: [
    { digits: 1005, places: 3, isNegative: false, decimals: 2 },
    { digits: 2675, places: 3, isNegative: true, decimals: 2 },
    { digits: 999_999, places: 3, isNegative: false, decimals: 2 },
    { digits: 5, places: 1, isNegative: false, decimals: 0 },
    { digits: 1, places: 1, isNegative: true, decimals: 0 },
    { digits: 4, places: 8, isNegative: true, decimals: 2 },
    { digits: 0, places: 0, isNegative: false, decimals: 0 },
  ],
  check({ digits, places, isNegative, decimals }) {
    const value = Number(`${isNegative ? '-' : ''}${digits}e-${places}`);
    const code = decimals === 0 ? '#,##0' : `#,##0.${'0'.repeat(decimals)}`;
    const scale = 10n ** BigInt(places);
    // Twice as much, so that the half is a whole number too
    const whole = (BigInt(digits) * 10n ** BigInt(decimals) * 2n + scale) / (scale * 2n);
    const text = String(whole).padStart(decimals + 1, '0');
    const split = text.length - decimals;
    const front = text.slice(0, split).replaceAll(/\B(?=(?:\d{3})+$)/gu, ',');
    const back = decimals === 0 ? '' : `.${text.slice(split)}`;
    const sign = isNegative && digits > 0 ? '-' : '';
    expect(shown(value, code)).toBe(`${sign}${front}${back}`);
    return Promise.resolve();
  },
});

oracle<number>({
  law: 'for every day that Excel counts, its number shows the date that many days on from the start of 1900',
  authority: 'Excel: day 1 is January 1, 1900, and 1900 has a February 29 as in Lotus 1-2-3',
  inputs: integer({ min: 1, max: 2_958_465 }),
  edges: [1, 31, 59, 60, 61, 366, 367, 36_525, 45_658, 2_958_465],
  check(day) {
    // After the day that never was, the calendar is one behind
    const date = new Date(Date.UTC(1900, 0, day > 60 ? day - 1 : day));
    const expected = day === 60 ? '1900-02-29' : date.toISOString().slice(0, 10);
    expect(shown(day, 'yyyy-mm-dd')).toBe(expected);
    return Promise.resolve();
  },
});

const PIECES =
  String.raw`0 # ? . , % E+ E- / 0/0 @ General y yyyy m mm mmmm d ddd h hh s ss .000 AM/PM A/P [h] [mm] [Red] [$€-407] [$-411] ggge [<1] [>=100] [=0] ; "text" " \ _ * _) *- [ ] 1 x 年 -`.split(
    ' ',
  );

oracle<{ pieces: string[]; value: number }>({
  law: 'for every text as a format, sensible or not, a number is shown and nothing is thrown',
  authority: 'docs/ui/office.md, "Files from strangers"',
  inputs: record({
    pieces: array(constantFrom(...PIECES), { maxLength: 8 }),
    value: double({ noNaN: true, noDefaultInfinity: true }),
  }),
  edges: [
    { pieces: ['yyyy', '0'], value: 45_658 },
    { pieces: ['yyyy', '%', '@', 'E+'], value: 45_658 },
    { pieces: ['yyyy'], value: -1 },
    { pieces: ['0', '/', '0'], value: 1e300 },
  ],
  check({ pieces, value }) {
    expect(shown(value, pieces.join(''))).toBeString();
    return Promise.resolve();
  },
});

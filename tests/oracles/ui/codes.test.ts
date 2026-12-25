/** What is put into a code is what a reader gets out of it. The reader is ZXing (../codeReader.ts). */
import { expect } from 'bun:test';

import { array, constantFrom, integer, oneof, record, string, type Arbitrary } from 'fast-check';

import { barcodeError, barsOf, type BarcodeKind } from '../../../packages/ui/jsx/lib/barcodeBars';
import { qrCells } from '../../../packages/ui/jsx/lib/qrCells';
import { LAST_VERSION, LEVELS, roomIn, type QrLevel } from '../../../packages/ui/jsx/lib/qrSizes';
import { readRows } from '../../codeReader';
import { oracle } from '../oracle';

const of = (letters: string, minLength: number, maxLength = minLength): Arbitrary<string> =>
  array(constantFrom(...Array.from(letters, String)), { minLength, maxLength }).map((all) =>
    all.join(''),
  );
const DIGITS = '0123456789';
const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ASCII = Array.from({ length: 128 }, (_, i) => String.fromCodePoint(i)).join('');

const rowsOf = (text: string, level: QrLevel): string[] => {
  const { side, cells } = qrCells(text, level) ?? { side: 0, cells: new Uint8Array() };
  return Array.from({ length: side }, (_, y) => cells.subarray(y * side, (y + 1) * side).join(''));
};

type Text = { text: string; level: QrLevel; covered: boolean };

/** A text that fills the code, for each of the 40 sizes at each of the 4 levels. */
const FULL: Text[] = Array.from({ length: LAST_VERSION }, (_, i) => i + 1).flatMap((version) =>
  LEVELS.map((level) => {
    // The kind and the length of the text take 12 bits, and 20 from version 10 on
    const length = roomIn(version, level).data - (version < 10 ? 2 : 3);
    return { text: 'soroe '.repeat(500).slice(0, length), level, covered: false };
  }),
);

oracle<Text>({
  law: 'a reader gets the text of a QR code, also from under a logo at level H',
  authority: 'docs/ui/components/codes.md; ISO/IEC 18004',
  inputs: record({
    text: oneof(
      string({ unit: 'grapheme', minLength: 1, maxLength: 200 }),
      of(DIGITS, 1, 300),
      of(`${DIGITS}${CAPITALS} $%*+-./:`, 1, 300),
    ),
    level: constantFrom<QrLevel>('L', 'M', 'Q', 'H'),
    covered: constantFrom(true, false),
  }),
  edges: [
    { text: 'a', level: 'L', covered: false },
    { text: '0', level: 'H', covered: true },
    { text: 'メニュー 🍵', level: 'M', covered: false },
    // The most that fits: digits, letters, bytes
    { text: '7'.repeat(7089), level: 'L', covered: false },
    { text: 'A'.repeat(4296), level: 'L', covered: false },
    { text: 'a'.repeat(2331), level: 'M', covered: false },
    ...FULL,
  ],
  check: async ({ text, level, covered }) => {
    const rows = rowsOf(text, covered ? 'H' : level);
    const from = Math.ceil(rows.length * 0.375);
    const to = Math.floor(rows.length * 0.625);
    const shown = rows.map((row, y) =>
      covered && y >= from && y < to
        ? row.slice(0, from) + row.slice(from, to).replaceAll('1', '0') + row.slice(to)
        : row,
    );
    const found = await readRows(shown, ['QRCode']);
    // The bytes: which alphabet they are in is a guess of each reader
    expect(new TextDecoder().decode(found?.bytes)).toBe(text);
  },
});

type Bars = { kind: BarcodeKind; value: string };

const barcodes = (kind: BarcodeKind, values: Arbitrary<string>): Arbitrary<Bars> =>
  values.map((value) => ({ kind, value }));

/** GS1: from the right, every second digit counts three times, and all of them make a multiple of ten. */
const withCheck = (digits: string): string => {
  const fromRight = digits.split('').toReversed();
  const sum = fromRight.reduce((all, digit, i) => all + Number(digit) * (i % 2 === 0 ? 3 : 1), 0);
  return `${digits}${String((10 - (sum % 10)) % 10)}`;
};

const FORMATS = {
  code_128: ['Code128'],
  ean_13: ['EAN13'],
  ean_8: ['EAN8'],
  upc_a: ['UPCA'],
  // Not the variant that reads `+A` as `a`
  code_39: ['Code39Std'],
  itf: ['ITF'],
  codabar: ['Codabar'],
} as const;

const read = (kind: BarcodeKind, value: string): string => {
  if (kind === 'ean_13' || kind === 'ean_8' || kind === 'upc_a') return withCheck(value);
  return kind === 'codabar' && !/^[A-D]/u.test(value) ? `A${value}A` : value;
};

oracle<Bars>({
  law: 'a reader gets the value of a barcode of any kind, with the check digit of a product',
  authority: 'docs/ui/components/codes.md; ISO/IEC 15417, 15420, 16388, 16390, EN 798',
  inputs: oneof(
    barcodes('code_128', of(ASCII, 1, 40)),
    barcodes('code_128', of(`${DIGITS}${DIGITS}aA\n`, 1, 40)),
    barcodes('ean_13', of(DIGITS, 12)),
    barcodes('ean_8', of(DIGITS, 7)),
    barcodes('upc_a', of(DIGITS, 11)),
    barcodes('code_39', of(`${DIGITS}${CAPITALS}-. $/+%`, 1, 30)),
    barcodes(
      'itf',
      integer({ min: 3, max: 20 }).chain((pairs) => of(DIGITS, pairs * 2)),
    ),
    barcodes('codabar', of(`${DIGITS}-$:/.+`, 3, 30)),
  ),
  edges: [
    { kind: 'code_128', value: ASCII.slice(0, 64) },
    { kind: 'code_128', value: ASCII.slice(64) },
    { kind: 'code_128', value: '12345' },
    { kind: 'code_128', value: 'a1234\t5678b' },
    { kind: 'ean_13', value: '490123456789' },
    { kind: 'ean_13', value: '000000000000' },
    { kind: 'codabar', value: 'B1234567D' },
  ],
  check: async ({ kind, value }) => {
    expect(barcodeError(value, kind)).toBeUndefined();
    const found = await readRows(
      Array.from({ length: 12 }, () => barsOf(value, kind)),
      [...FORMATS[kind]],
    );
    const text = new TextDecoder().decode(found?.bytes);
    // ZXing may say 12 digits as 13, with a zero in front
    expect(kind === 'upc_a' ? text.padStart(13, '0') : text).toBe(
      kind === 'upc_a' ? read(kind, value).padStart(13, '0') : read(kind, value),
    );
  },
});

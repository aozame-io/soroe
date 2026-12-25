/**
 * The font viewer opens files that other people made. Whatever is in the bytes, looking into them
 * comes to an end, never throws, and tells only characters that exist, each once and in order.
 *
 *   readFont(a font with any bytes changed)   → what can still be read
 *   readFont('OTTO' and then noise)           → a font without names
 *   characters                                → [0x20, 0x41, 0x1F600], never 0xD800 or 0x110000
 */
import { expect } from 'bun:test';
import { join } from 'node:path';

import { array, constantFrom, nat, record, tuple, uint8Array, type Arbitrary } from 'fast-check';

import { readFont } from '../../../packages/ui/jsx/lib/fontFile';
import { cmapOf, fontOf, FONTS, format12, letters, WOFF2 } from '../../ui/files/fontBytes';
import { oracle } from '../oracle';

const REAL = await Promise.all(
  [join(FONTS, 'geist.woff'), WOFF2].map((path) => Bun.file(path).bytes()),
);
const PLAIN = fontOf({ cmap: cmapOf(format12([0x20, 0x7e, 1], [0x4e_00, 0x4e_ff, 96])) });

/** A font, and bytes to put in it: mostly near its start, where the places of its tables are. */
const changed: Arbitrary<Uint8Array> = record({
  font: constantFrom(PLAIN, ...REAL),
  changes: array(tuple(nat({ max: 400 }), nat({ max: 255 })), { minLength: 1, maxLength: 12 }),
  cut: nat({ max: 3 }),
}).map(({ font, changes, cut }) => {
  const bytes = new Uint8Array(font);
  changes.forEach(([at, value]) => {
    if (at >= 4 && at < bytes.length) bytes[at] = value;
  });
  return cut === 0 ? bytes.subarray(0, Math.floor(bytes.length / 2)) : bytes;
});

async function check(bytes: Uint8Array): Promise<void> {
  const font = await readFont(bytes);
  if (font === undefined) return;
  let before = 0x1f;
  let wrong = 0;
  font.characters.forEach((code) => {
    if (code <= before || code > 0x10_ff_ff || (code >= 0xd8_00 && code < 0xe0_00)) wrong += 1;
    before = code;
  });
  expect(wrong).toBe(0);
  if (!font.read) expect(font.characters).toEqual([]);
}

oracle({
  law: 'a font with any bytes changed is read as far as it goes, with characters that exist',
  authority: 'docs/ui/components/fonts.md, "Fonts from other people"',
  inputs: changed,
  edges: [
    PLAIN.subarray(0, 12),
    fontOf({ cmap: cmapOf(format12([0, 0x10_ff_ff, 0])) }),
    fontOf({ cmap: cmapOf(format12([0x20, 0xff_ff_ff_ff, 1])) }),
    fontOf({ cmap: [], name: [0, 0], fvar: [1], maxp: [], GSUB: [0] }),
  ],
  check,
});

oracle({
  law: 'noise after the first letters of a font is no reason to throw',
  authority: 'docs/ui/components/fonts.md, "Fonts from other people"',
  inputs: tuple(
    constantFrom('OTTO', 'true', 'wOFF', 'wOF2'),
    uint8Array({ minLength: 8, maxLength: 300 }),
  ).map(([start, rest]) => new Uint8Array([...letters(start), ...rest])),
  edges: [new Uint8Array(letters('wOF2')), new Uint8Array(letters('wOFF00000000'))],
  check,
});

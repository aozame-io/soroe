/** What is in the file of a font: names, characters, axes and features, from each format. */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { readFont } from '../../packages/ui/jsx/lib/fontFile';
import {
  codeOf,
  drawnOf,
  findCharacters,
  groupCharacters,
  lacking,
  sampleFor,
  scriptName,
} from '../../packages/ui/jsx/lib/fontText';
import { cmapOf, fontOf, FONTS, format12, letters, namesOf, u16, u32, WOFF2 } from './fontBytes';

async function charactersOf(cmap: number[]) {
  const font = await readFont(fontOf({ cmap }));
  return font?.characters;
}

describe('a real font', () => {
  test('packed as WOFF', async () => {
    const font = await readFont(await Bun.file(join(FONTS, 'geist.woff')).bytes());
    expect(font).toMatchObject({
      format: 'woff',
      read: true,
      family: 'Geist',
      style: 'Regular',
      glyphs: 497,
      licenseUrl: 'https://openfontlicense.org',
      axes: [{ tag: 'wght', name: 'Weight', min: 400, default: 400, max: 700 }],
    });
    expect(font?.styles.map(({ name, values }) => [name, values['wght']])).toEqual([
      ['Regular', 400],
      ['Medium', 500],
      ['SemiBold', 600],
      ['Bold', 700],
    ]);
    expect(font?.features).toContain('tnum');
    expect(font?.characters).toHaveLength(332);
  });
  test('the same out of a WOFF2, unpacked here or by the app', async () => {
    const packed = await Bun.file(WOFF2).bytes();
    const woff = await readFont(await Bun.file(join(FONTS, 'geist.woff')).bytes());
    const expected = { ...woff, format: 'woff2' };
    expect(await readFont(packed)).toEqual(expected as never);
    const { brotliDecompressSync } = await import('node:zlib');
    let given = 0;
    const unpack = (part: Uint8Array): Uint8Array => {
      given = part.byteLength;
      return new Uint8Array(brotliDecompressSync(part));
    };
    expect(await readFont(packed, { unpack })).toEqual(expected as never);
    expect(given).toBeGreaterThan(20_000);
  });
  test('a WOFF2 that cannot be unpacked is still a font', async () => {
    const font = await readFont(await Bun.file(WOFF2).bytes(), {
      unpack: () => Promise.reject(new Error('no Brotli here')),
    });
    expect(font).toEqual({
      format: 'woff2',
      read: false,
      characters: [],
      axes: [],
      styles: [],
      features: [],
    });
  });
});

describe('a file that is no font', () => {
  test('by its first letters', async () => {
    expect(await readFont(new Uint8Array(letters('%PDF-1.7 and more')))).toBeUndefined();
    expect(await readFont(new Uint8Array(3))).toBeUndefined();
  });
  test('a WOFF that says less than it unpacks to is not looked into', async () => {
    const bytes = await Bun.file(join(FONTS, 'geist.woff')).bytes();
    const view = new DataView(bytes.buffer);
    for (let at = 44; at < 44 + 20 * view.getUint16(12); at += 20)
      view.setUint32(at + 12, view.getUint32(at + 8) + 1);
    expect(await readFont(bytes)).toMatchObject({ format: 'woff', read: false });
  });
});

describe('names', () => {
  const name = namesOf(
    { id: 1, text: 'Old family', platform: 1, language: 0 },
    { id: 1, text: 'Family Bold' },
    { id: 16, text: 'Family' },
    { id: 16, text: '\u66F8\u4F53', language: 0x04_11 },
    { id: 2, text: 'Regular' },
    { id: 9, text: 'Mac only', platform: 1, language: 0 },
    { id: 8, text: 'In Dutch', language: 0x04_13 },
  );
  test('in the language where there is one, else in English', async () => {
    const font = fontOf({ name });
    expect(await readFont(font, { locale: 'ja-JP' })).toMatchObject({
      family: '\u66F8\u4F53',
      style: 'Regular',
    });
    expect(await readFont(font, { locale: 'fr' })).toMatchObject({ family: 'Family' });
    expect(await readFont(font)).toMatchObject({ designer: 'Mac only', maker: undefined });
  });
  test('the name for Windows counts before the one for the Mac', async () => {
    const own = namesOf(
      { id: 1, text: 'Windows' },
      { id: 1, text: 'Mac', platform: 1, language: 0 },
    );
    expect(await readFont(fontOf({ name: own }))).toMatchObject({ family: 'Windows' });
  });
});

describe('characters', () => {
  test('of ranges over all of Unicode; a glyph 0 is none, and controls are left out', async () => {
    const list = format12([0, 0x21, 1], [0x41, 0x43, 0], [0x1_f6_00, 0x1_f6_01, 9]);
    expect(await charactersOf(cmapOf(list, 3, 10))).toEqual([
      0x20, 0x21, 0x42, 0x43, 0x1_f6_00, 0x1_f6_01,
    ]);
  });
  test('ranges that overlap or go past Unicode end the list', async () => {
    expect(await charactersOf(cmapOf(format12([0x41, 0x42, 1], [0x42, 0x50, 1])))).toEqual([
      0x41, 0x42,
    ]);
    expect(await charactersOf(cmapOf(format12([0x41, 0xff_ff_ff_ff, 1])))).toEqual([]);
  });
  test('of the first plane: by a step, and by a list of glyphs', async () => {
    // Two ranges and the end: A to C by adding 1; a to c by the list 5, 0, 7
    const list = [
      ...u16(4, 0, 0, 6, 0, 0, 0),
      ...u16(0x43, 0x63, 0xff_ff, 0),
      ...u16(0x41, 0x61, 0xff_ff),
      ...u16(1, 0, 1),
      ...u16(0, 4, 0),
      ...u16(5, 0, 7),
    ];
    expect(await charactersOf(cmapOf(list))).toEqual([0x41, 0x42, 0x43, 0x61, 0x63]);
  });
  test('of a plain list', async () => {
    expect(await charactersOf(cmapOf(u16(6, 0, 0, 0x30, 3, 1, 0, 2)))).toEqual([0x30, 0x32]);
  });
  test('from the best list, and none from one that is not known', async () => {
    const small = u16(6, 0, 0, 0x30, 1, 1);
    const both = [
      ...u16(0, 2, 3, 1),
      ...u32(20),
      ...u16(3, 10),
      ...u32(20 + small.length),
      ...small,
      ...format12([0x61, 0x62, 1]),
    ];
    expect(await charactersOf(both)).toEqual([0x61, 0x62]);
    expect(await charactersOf(cmapOf(u16(6, 0, 0, 0x30, 1, 1), 0, 3))).toEqual([0x30]);
    expect(await charactersOf(cmapOf(u16(14, 0, 0), 0, 5))).toEqual([]);
  });
});

describe('which characters to show', () => {
  const CODES = Array.from('A0\u03A9\u3042\u6F22\u0301\u16A0', (c) => c.codePointAt(0) ?? 0);
  test('by script, with marks and digits as symbols and the rest at the end', () => {
    expect(
      groupCharacters(CODES).map(({ id, characters }) => [id, String.fromCodePoint(...characters)]),
    ).toEqual([
      ['Latn', 'A'],
      ['Grek', '\u03A9'],
      ['Hira', '\u3042'],
      ['Hani', '\u6F22'],
      ['symbols', '0\u0301'],
      ['other', '\u16A0'],
    ]);
  });
  test('names of scripts, codes, and a mark on a ring', () => {
    expect(scriptName('Grek', 'en')).toBe('Greek');
    expect(scriptName('Grek', 'not a locale')).toBe('Grek');
    expect(codeOf(0x41)).toBe('U+0041');
    expect(codeOf(0x1_f6_00)).toBe('U+1F600');
    expect(drawnOf(0x3_01)).toBe('\u25CC\u0301');
    expect(drawnOf(0x41)).toBe('A');
  });
  test('found by code or as they are', () => {
    expect(findCharacters('u+3042', CODES)).toEqual([0x30_42]);
    expect(findCharacters(' 0xA0 ', CODES)).toEqual([]);
    expect(findCharacters('0A', CODES)).toEqual([0x41, 0x30]);
  });
  test('what a text has and the font has not, each once and without spaces', () => {
    expect(lacking('A BB\n\u200Dc', new Set([0x41]))).toEqual(['B', 'c']);
  });
  test('the first text the font has all of, else its own first characters', () => {
    expect(sampleFor(['\u3044', 'A 0'], CODES)).toBe('A 0');
    expect(sampleFor(['xyz'], CODES)).toBe(String.fromCodePoint(...CODES));
    expect(sampleFor(['xyz'], [])).toBe('xyz');
  });
});

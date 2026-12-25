/** Small fonts for the tests of the font viewer, written table by table. They have no drawings. */
import { join } from 'node:path';

export const FONTS = join(import.meta.dir, '../../../packages/ui-catalog/stories/fonts');
export const WOFF2 = join(import.meta.dir, '../../../packages/ui/src/fonts/soroe-sans.woff2');

export const u16 = (...values: number[]): number[] =>
  values.flatMap((value) => [Math.floor(value / 256) % 256, value % 256]);
export const u32 = (...values: number[]): number[] =>
  values.flatMap((value) => u16(Math.floor(value / 65_536), value % 65_536));
export const letters = (text: string): number[] => Array.from(text, (c) => c.codePointAt(0) ?? 0);

/** A TrueType file with these tables. */
export function fontOf(tables: Readonly<Record<string, number[]>>, start = u32(0x1_00_00)) {
  const entries = Object.entries(tables);
  let at = 12 + 16 * entries.length;
  const heads = entries.flatMap(([tag, bytes]) => {
    const head = [...letters(tag), ...u32(0, at, bytes.length)];
    at += bytes.length;
    return head;
  });
  return new Uint8Array([
    ...start,
    ...u16(entries.length, 0, 0, 0),
    ...heads,
    ...entries.flatMap(([, bytes]) => bytes),
  ]);
}

/** A `cmap` with one list of characters. */
export const cmapOf = (list: number[], platform = 3, encoding = 1): number[] => [
  ...u16(0, 1, platform, encoding),
  ...u32(12),
  ...list,
];

/** Ranges of characters for all of Unicode: first, last, the glyph of the first. */
export const format12 = (...ranges: [number, number, number][]): number[] => [
  ...u16(12, 0),
  ...u32(16 + 12 * ranges.length, 0, ranges.length),
  ...ranges.flatMap((range) => u32(...range)),
];

type Name = { id: number; text: string; platform?: number; language?: number };
/** A `name` table. Names for Windows (3) are in UTF-16. */
export function namesOf(...names: Name[]): number[] {
  const texts: number[] = [];
  const heads = names.flatMap(({ id, text, platform = 3, language = 0x04_09 }) => {
    const bytes = platform === 1 ? letters(text) : u16(...letters(text));
    const head = u16(platform, platform === 1 ? 0 : 1, language, id, bytes.length, texts.length);
    texts.push(...bytes);
    return head;
  });
  return [...u16(0, names.length, 6 + 12 * names.length), ...heads, ...texts];
}

/**
 * Reads the tables of a font that say what is in it: its names, its characters, its axes. The bytes
 * may come from anybody. Every place is checked before it is read, and a table that makes no sense
 * counts as not there. Places in a small file can name the same bytes again and again, so what is read
 * in all has a limit too.
 */
import type { FontAxis, FontStyle } from './fontFile';

/** The bytes of each table, by its tag. */
export type Tables = ReadonlyMap<string, Uint8Array>;

export const viewOf = (bytes: Uint8Array): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Four letters, such as `cmap`. */
export const tagAt = (view: DataView, at: number): string =>
  String.fromCodePoint(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));

/** What `read` finds in a table, or `none` where it is not there or broken. */
export function readTable<T>(
  tables: Tables,
  tag: string,
  none: T,
  read: (view: DataView, bytes: Uint8Array) => T,
): T {
  const bytes = tables.get(tag);
  if (bytes === undefined) return none;
  try {
    return read(viewOf(bytes), bytes);
  } catch (error) {
    // A place outside the table
    if (error instanceof RangeError) return none;
    throw error;
  }
}

/** The names of a font: the number of what is named, then the language, then the text. */
export type FontNames = ReadonlyMap<number, ReadonlyMap<string, string>>;

/** What Windows calls the languages: the lower ten bits of its number. */
const LANGUAGES: Readonly<Record<number, string>> = {
  0x04: 'zh',
  0x07: 'de',
  0x09: 'en',
  0x0a: 'es',
  0x0c: 'fr',
  0x10: 'it',
  0x11: 'ja',
  0x12: 'ko',
  0x16: 'pt',
  0x19: 'ru',
};

/** Names for Windows and for all of Unicode are in UTF-16; old ones for the Mac are Latin. */
function languageOf(platform: number, language: number): string | undefined {
  if (platform === 3) return LANGUAGES[language % 0x4_00];
  return platform === 0 || (platform === 1 && language === 0) ? 'en' : undefined;
}

/** So many bytes of names are read. A font with its license in every language has some 300 KB. */
const MOST_NAMES = 2 * 1024 * 1024;

export function readNames(tables: Tables): FontNames {
  const names = new Map<number, Map<string, string>>();
  const [mac, unicode] = [new TextDecoder('macintosh'), new TextDecoder('utf-16be')];
  let left = MOST_NAMES;
  return readTable(tables, 'name', names, (view, bytes) => {
    const [count, texts] = [view.getUint16(2), view.getUint16(4)];
    // oxlint-disable-next-line no-restricted-syntax -- stops when the names take too much room
    for (let i = 0; i < count; i += 1) {
      const at = 6 + i * 12;
      const platform = view.getUint16(at);
      const language = languageOf(platform, view.getUint16(at + 4));
      if (language === undefined) continue;
      const id = view.getUint16(at + 6);
      const own = names.get(id) ?? new Map<string, string>();
      // The name for Windows counts before the one for the Mac, wherever it stands
      if (platform !== 3 && own.has(language)) continue;
      const start = texts + view.getUint16(at + 10);
      const part = bytes.subarray(start, start + view.getUint16(at + 8));
      left -= part.byteLength;
      if (left < 0) break;
      const text = (platform === 1 ? mac : unicode).decode(part).replaceAll('\0', '').trim();
      if (text !== '') names.set(id, own.set(language, text));
    }
    return names;
  });
}

const LAST = 0x10_ff_ff;

/** Characters of ranges in rising order. What overlaps is broken, and could go on without end. */
function format12(view: DataView, start: number): number[] {
  const found: number[] = [];
  const count = view.getUint32(start + 12);
  let before = -1;
  // oxlint-disable-next-line no-restricted-syntax -- stops at the first damaged range
  for (let i = 0; i < count; i += 1) {
    const at = start + 16 + i * 12;
    const first = view.getUint32(at);
    const last = view.getUint32(at + 4);
    const glyph = view.getUint32(at + 8);
    if (first <= before || last < first || last > LAST) break;
    // oxlint-disable-next-line no-restricted-syntax -- a range can have tens of thousands of characters
    for (let code = first; code <= last; code += 1) if (glyph + code - first > 0) found.push(code);
    before = last;
  }
  return found;
}

function format4(view: DataView, start: number): number[] {
  const found: number[] = [];
  const size = view.getUint16(start + 6);
  const ends = start + 14;
  const starts = ends + size + 2;
  let before = -1;
  // oxlint-disable-next-line no-restricted-syntax -- stops at the first damaged range
  for (let i = 0; i < size; i += 2) {
    const last = view.getUint16(ends + i);
    const first = view.getUint16(starts + i);
    if (first <= before || last < first) break;
    const delta = view.getUint16(starts + size + i);
    const place = starts + 2 * size + i;
    const offset = view.getUint16(place);
    // oxlint-disable-next-line no-restricted-syntax -- a range can have tens of thousands of characters
    for (let code = first; code <= last && code < 0xff_ff; code += 1) {
      const at = place + offset + 2 * (code - first);
      const glyph = offset === 0 ? code : at + 2 > view.byteLength ? 0 : view.getUint16(at);
      if (glyph !== 0 && (glyph + delta) % 0x1_00_00 !== 0) found.push(code);
    }
    before = last;
  }
  return found;
}

function format6(view: DataView, start: number): number[] {
  const [first, count] = [view.getUint16(start + 6), view.getUint16(start + 8)];
  return Array.from({ length: count }, (_, i) => first + i).filter(
    (_, i) => view.getUint16(start + 10 + 2 * i) !== 0,
  );
}

const FORMATS: Readonly<Record<number, typeof format4>> = { 4: format4, 6: format6, 12: format12 };

/** The lists of characters a font has, the best first: all of Unicode, its first plane, signs. */
const rank = (platform: number, encoding: number): number => {
  if (platform === 3) return [2, 1][encoding] ?? (encoding === 10 ? 4 : 0);
  return platform === 0 && encoding !== 5 ? (encoding >= 4 ? 3 : 1) : 0;
};

const isShown = (code: number): boolean =>
  code >= 0x20 && !(code >= 0x7f && code < 0xa0) && !(code >= 0xd8_00 && code < 0xe0_00);

/** The characters a font has a drawing for, as numbers in Unicode, in rising order. */
export function readCharacters(tables: Tables): number[] {
  return readTable<number[]>(tables, 'cmap', [], (view) => {
    let best: { rank: number; at: number } | undefined;
    Array.from({ length: view.getUint16(2) }, (_, i) => 4 + i * 8).forEach((at) => {
      const own = rank(view.getUint16(at), view.getUint16(at + 2));
      const start = view.getUint32(at + 4);
      if (own > (best?.rank ?? 0) && view.getUint16(start) in FORMATS)
        best = { rank: own, at: start };
    });
    if (best === undefined) return [];
    return (FORMATS[view.getUint16(best.at)]?.(view, best.at) ?? []).filter(isShown);
  });
}

/** A number with 16 bits before the point and 16 after it. */
const fixed = (view: DataView, at: number): number => view.getInt32(at) / 0x1_00_00;

/** More than any font has: the largest have some thirty axes, and some hundred styles. */
const MOST_AXES = 64;
const MOST_STYLES = 1024;
/** The name of an axis or a style stands on a button or in a list. */
const LONGEST = 100;

/** What can be changed in a variable font, and the styles it has names for. */
export function readAxes(
  tables: Tables,
  nameOf: (id: number) => string | undefined,
): { axes: FontAxis[]; styles: FontStyle[] } {
  return readTable(tables, 'fvar', { axes: [], styles: [] }, (view) => {
    const [first, count, size] = [view.getUint16(4), view.getUint16(8), view.getUint16(10)];
    const [styleCount, styleSize] = [view.getUint16(12), view.getUint16(14)];
    // One that is smaller than what is in it would lie over the next one
    if (count > MOST_AXES || size < 20 || styleCount > MOST_STYLES || styleSize < 4 + 4 * count)
      return { axes: [], styles: [] };
    const axes = Array.from({ length: count }, (_, i): FontAxis => {
      const at = first + i * size;
      const tag = tagAt(view, at);
      return {
        tag,
        name: nameOf(view.getUint16(at + 18))?.slice(0, LONGEST) ?? tag,
        min: fixed(view, at + 4),
        default: fixed(view, at + 8),
        max: fixed(view, at + 12),
      };
    });
    const styles = Array.from({ length: styleCount }, (_, i): FontStyle | undefined => {
      const at = first + count * size + i * styleSize;
      const name = nameOf(view.getUint16(at))?.slice(0, LONGEST);
      const values = Object.fromEntries(
        axes.map(({ tag }, n) => [tag, fixed(view, at + 4 + 4 * n)]),
      );
      return name === undefined ? undefined : { name, values };
    });
    return { axes, styles: styles.filter((style) => style !== undefined) };
  });
}

/** Many more than there are to choose from: the details name them one after the other. */
const MOST_FEATURES = 1024;

/** The features a text can turn on, such as `liga` and `smcp`, in the order of the alphabet. */
export function readFeatures(tables: Tables): string[] {
  const found = ['GSUB', 'GPOS'].flatMap((table) =>
    readTable<string[]>(tables, table, [], (view) => {
      const at = view.getUint16(6);
      const count = Math.min(view.getUint16(at), MOST_FEATURES);
      return Array.from({ length: count }, (_, i) => tagAt(view, at + 2 + i * 6));
    }),
  );
  return [...new Set(found)].toSorted();
}

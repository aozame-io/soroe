/** Opens the file of a font (TrueType, OpenType, WOFF, WOFF2) and tells what is in it. */
import {
  readAxes,
  readCharacters,
  readFeatures,
  readNames,
  readTable,
  tagAt,
  viewOf,
  type Tables,
} from './fontTables';

/** What can be changed in a variable font, such as its weight (`wght`). */
export type FontAxis = { tag: string; name: string; min: number; default: number; max: number };

/** A style a variable font has a name for, and where its axes are then. */
export type FontStyle = { name: string; values: Readonly<Record<string, number>> };

export type FontInfo = {
  format: 'ttf' | 'otf' | 'woff' | 'woff2';
  /**
   * Whether the file could be looked into. `false` for a WOFF2 in a browser that cannot unpack it for a
   * page, and without `unpack`: its text is drawn, but all that follows is empty.
   */
  read: boolean;
  family?: string | undefined;
  style?: string | undefined;
  version?: string | undefined;
  designer?: string | undefined;
  maker?: string | undefined;
  copyright?: string | undefined;
  license?: string | undefined;
  licenseUrl?: string | undefined;
  glyphs?: number | undefined;
  /** What it has a drawing for, as numbers in Unicode, in rising order. */
  characters: readonly number[];
  /** What can be changed in a variable font. */
  axes: readonly FontAxis[];
  /** The styles a variable font has names for. */
  styles: readonly FontStyle[];
  /** The features a text can turn on, such as `liga`. */
  features: readonly string[];
};

/** Unpacks Brotli, which is what a WOFF2 is packed with. */
export type Unpack = (packed: Uint8Array) => Uint8Array | Promise<Uint8Array>;

/** Larger than any font. A few bytes can be packed so that they fill the memory when they are unpacked. */
const MOST = 256 * 1024 * 1024;

async function inflate(
  packed: Uint8Array,
  format: 'deflate' | 'brotli',
  most: number,
): Promise<Uint8Array> {
  // `brotli` is newer than the types; a browser without it throws, which `open` expects
  const known = format as CompressionFormat;
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  const stream = new Blob([new Uint8Array(packed)])
    .stream()
    .pipeThrough(new DecompressionStream(known));
  const reader = stream.getReader();
  // oxlint-disable-next-line no-restricted-syntax -- reads piece by piece, and stops at the end or when there is too much
  for (;;) {
    // oxlint-disable-next-line eslint/no-await-in-loop -- each piece comes after the one before
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > most) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- the last thing that is done
      await reader.cancel();
      throw new RangeError('larger than the file says');
    }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

function openPlain(view: DataView, bytes: Uint8Array): Tables {
  const tables = new Map<string, Uint8Array>();
  Array.from({ length: view.getUint16(4) }, (_, i) => 12 + i * 16).forEach((at) => {
    const start = view.getUint32(at + 8);
    tables.set(tagAt(view, at), bytes.subarray(start, start + view.getUint32(at + 12)));
  });
  return tables;
}

/** Larger than any of the tables that are read. */
const MOST_TABLE = 16 * 1024 * 1024;

/** The tables that are read. The others, with the drawings, stay packed. */
const WANTED = new Set(['name', 'cmap', 'fvar', 'maxp', 'GSUB', 'GPOS']);

async function openWoff(view: DataView, bytes: Uint8Array): Promise<Tables> {
  const entries = Array.from({ length: view.getUint16(12) }, (_, i) => {
    const at = 44 + i * 20;
    const start = view.getUint32(at + 4);
    const packed = view.getUint32(at + 8);
    const size = view.getUint32(at + 12);
    return { tag: tagAt(view, at), part: bytes.subarray(start, start + packed), size };
  });
  // Each once: a small file can name the same packed bytes sixty thousand times
  const wanted = [...WANTED].flatMap(
    (tag) => entries.find((entry) => entry.tag === tag && entry.size <= MOST_TABLE) ?? [],
  );
  return new Map(
    await Promise.all(
      wanted.map(
        async ({ tag, part, size }) =>
          [tag, part.byteLength < size ? await inflate(part, 'deflate', size) : part] as const,
      ),
    ),
  );
}

/** The tables a WOFF2 names with a number. */
const TAGS =
  'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill';
const knownTag = (n: number): string => TAGS.slice(n * 5, n * 5 + 4);

/** The tables of a WOFF2 are packed as one, one after the other. */
async function openWoff2(view: DataView, bytes: Uint8Array, unpack: Unpack): Promise<Tables> {
  let at = 48;
  const length = (): number => {
    let value = 0;
    // oxlint-disable-next-line no-restricted-syntax -- up to five bytes: the last one is the one that says so
    for (let i = 0; i < 5; i += 1) {
      const byte = view.getUint8(at);
      at += 1;
      value = value * 128 + (byte % 128);
      if (byte < 128) return value;
    }
    throw new RangeError('no length');
  };
  let end = 0;
  const places = Array.from({ length: view.getUint16(12) }, () => {
    const flags = view.getUint8(at);
    at += 1;
    let tag = knownTag(flags % 64);
    if (flags % 64 === 63) {
      tag = tagAt(view, at);
      at += 4;
    }
    const kind = Math.floor(flags / 64);
    const own = length();
    // The drawings are changed before they are packed, unless it says 3; the others if it says so
    const isChanged = tag === 'glyf' || tag === 'loca' ? kind !== 3 : kind !== 0;
    const start = end;
    end += isChanged ? length() : own;
    return { tag, start, end };
  });
  if (end > MOST) throw new RangeError('too large');
  const all = await unpack(bytes.subarray(at, at + view.getUint32(20)));
  return new Map(places.map((place) => [place.tag, all.subarray(place.start, place.end)]));
}

const FORMATS: Readonly<Record<string, FontInfo['format']>> = {
  '\0\u{1}\0\0': 'ttf',
  true: 'ttf',
  OTTO: 'otf',
  wOFF: 'woff',
  wOF2: 'woff2',
};

/** The tables, or undefined where the file cannot be unpacked or is broken. */
async function open(
  format: FontInfo['format'],
  bytes: Uint8Array,
  unpack: Unpack | undefined,
): Promise<Tables | undefined> {
  const view = viewOf(bytes);
  try {
    if (format === 'woff') return await openWoff(view, bytes);
    if (format === 'woff2')
      return await openWoff2(view, bytes, unpack ?? ((part) => inflate(part, 'brotli', MOST)));
    return openPlain(view, bytes);
  } catch {
    // The browser draws the font, or says that it cannot: that it cannot be looked into is no failure
    return undefined;
  }
}

/**
 * What is in the file of a font, with its names in a language where it has them. Undefined for what is
 * no font by its first letters. Whether it can be drawn is for the browser to say.
 */
export async function readFont(
  bytes: Uint8Array,
  { locale = 'en', unpack }: { locale?: string; unpack?: Unpack | undefined } = {},
): Promise<FontInfo | undefined> {
  const format = bytes.byteLength < 12 ? undefined : FORMATS[tagAt(viewOf(bytes), 0)];
  if (format === undefined) return undefined;
  const tables = await open(format, bytes, unpack);
  if (tables === undefined)
    return { format, read: false, characters: [], axes: [], styles: [], features: [] };
  const names = readNames(tables);
  const language = locale.toLowerCase().split('-')[0] ?? '';
  const nameOf = (id: number): string | undefined => {
    const all = names.get(id);
    return all?.get(language) ?? all?.get('en') ?? all?.values().next().value;
  };
  return {
    format,
    read: true,
    // 16 and 17 are there where a family has more than the four styles of old
    family: nameOf(16) ?? nameOf(1),
    style: nameOf(17) ?? nameOf(2),
    version: nameOf(5),
    designer: nameOf(9),
    maker: nameOf(8),
    copyright: nameOf(0),
    license: nameOf(13),
    licenseUrl: nameOf(14),
    glyphs: readTable<number | undefined>(tables, 'maxp', undefined, (view) => view.getUint16(4)),
    characters: readCharacters(tables),
    ...readAxes(tables, nameOf),
    features: readFeatures(tables),
  };
}

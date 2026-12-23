/** What a map is made of: shapes with a code, as data that an app can replace with its own. */
import type { MapProjection } from './project';

/** One country, or any other area with a code of its own. */
export type MapShape = {
  /**
   * Its code: for a country the two letters of ISO 3166-1 (`JP`). An area without such a code has
   * the one its source gives it.
   */
  id: string;
  /** Its outline, as `encodeRings` writes it (`mapFromGeoJson` does that for you). */
  rings: string;
  /** Its name in English, for an area that `Intl.DisplayNames` has no name for. */
  name?: string;
  /** That name in other languages, by language: `{ ja: '東京都' }`. */
  names?: Readonly<Record<string, string>>;
  /** The part of the world, or of the country, it is counted in: `africa`, `asia`, `kanto`… */
  region?: string;
};

/** A frame in degrees. Where `east` is less than `west`, the frame goes across 180°. */
export type MapBox = { west: number; south: number; east: number; north: number };

/** The shapes of a map, with where they come from. */
export type MapData = {
  /** Where the outlines come from, to say so beside the map or in the credits of the app. */
  source: string;
  /** The corners of the outlines are whole numbers: degrees times ten to this. */
  precision: number;
  /** How the map is laid flat when the app does not say it (`projection`). Left out, `equal-earth`. */
  projection?: MapProjection;
  /** What is in the frame when the app does not say it (`focus`). Left out, the whole world. */
  frame?: MapBox;
  /**
   * Parts that lie far from the rest, and where they are drawn instead: the place of the north-west
   * corner, and how large (`scale`: 0.5 is half as large as the rest; left out, 1). They are moved only
   * while the app gives no `focus`.
   */
  insets?: readonly { from: MapBox; to: readonly [lon: number, lat: number]; scale?: number }[];
  /**
   * What a shape is, by language: `{ en: 'Prefecture', ja: '都道府県' }`. It is the heading of the first
   * column of the table. Left out, `Country`.
   */
  heading?: Readonly<Record<string, string>>;
  shapes: readonly MapShape[];
};

/**
 * The shapes of the maps this package carries, which are written as one line of text each, with `;`
 * between its parts: the code, the part of the world, the name in English and in each of `languages`,
 * the outline.
 */
export const shapesOf = (lines: readonly string[], languages: readonly string[] = []): MapShape[] =>
  lines.map((line) => {
    const [id = '', region = '', name = '', ...rest] = line.split(';');
    const rings = rest[languages.length] ?? '';
    return {
      id,
      rings,
      ...(name === '' ? {} : { name }),
      ...(languages.length === 0
        ? {}
        : {
            names: Object.fromEntries(languages.map((language, at) => [language, rest[at] ?? ''])),
          }),
      ...(region === '' ? {} : { region }),
    };
  });

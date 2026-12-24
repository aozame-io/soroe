/** What a map is made of: shapes with a code, as data that an app can replace with its own. */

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
  /** The part of the world it is counted in: `africa`, `asia`, `europe`… */
  region?: string;
};

/** The shapes of a map, with where they come from. */
export type MapData = {
  /** Where the outlines come from, to say so beside the map or in the credits of the app. */
  source: string;
  /** The corners of the outlines are whole numbers: degrees times ten to this. */
  precision: number;
  shapes: readonly MapShape[];
};

/**
 * The shapes of the maps this package carries, which are written as one line of text each, with `;`
 * between its parts: the code, the part of the world, the name, the outline.
 */
export const shapesOf = (lines: readonly string[]): MapShape[] =>
  lines.map((line) => {
    const [id = '', region = '', name = '', rings = ''] = line.split(';');
    return {
      id,
      rings,
      ...(name === '' ? {} : { name }),
      ...(region === '' ? {} : { region }),
    };
  });

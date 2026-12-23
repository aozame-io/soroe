/**
 * How the globe is laid flat. Each projection takes a longitude counted from the middle of the map
 * (-180 to 180) and a latitude, and gives a place on a sheet that is `WIDTH` wide, with the middle of
 * the map at 0, 0 and the south below (y grows downwards, as on a screen).
 */
import type { Point } from './codec';

/**
 * - `equal-earth`: areas keep their size, so a large country is as large as it is (the default: a
 *   map that is colored by numbers is read by area).
 * - `equirectangular`: degrees are a plain grid.
 * - `mercator`: shapes keep their angles, as on web maps; areas near the poles grow a lot.
 * - `conic`: areas keep their size, and one country keeps its shape too, with north at the top in its
 *   middle (Albers). It is for a map of one country, whose latitudes it is fitted to.
 */
export type MapProjection = 'equal-earth' | 'equirectangular' | 'mercator' | 'conic';

/** The two parallels that a cone cuts the globe at: between them, shapes are nearly true. */
export type Parallels = readonly [south: number, north: number];

/** The width of the whole world on the sheet, in the units of the SVG. */
export const WIDTH = 9000;

const RAD = Math.PI / 180;
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const M = Math.sqrt(3) / 2;
/** Mercator has no poles: the sheet ends here, as web maps do. */
const MERCATOR_LIMIT = 85.05113;

export type Flat = (lon: number, lat: number) => Point;

/** Those of a map that does not say what its frame is. */
const MIDDLE_LATITUDES: Parallels = [20, 50];

/** The parallels for what lies between two latitudes: a sixth of the way from each. */
export const parallelsOf = (frame: { south: number; north: number } | undefined): Parallels => {
  if (frame === undefined) return MIDDLE_LATITUDES;
  const part = (frame.north - frame.south) / 6;
  return [frame.south + part, frame.north - part];
};

function conic([south, north]: Parallels): Flat {
  const [first, second] = [Math.sin(south * RAD), Math.sin(north * RAD)];
  // Parallels as far south as north of the equator would make a cone without a tip
  const turn = (first + second) / 2 || 1e-6;
  const base = 1 - first ** 2 + 2 * turn * first;
  const unit = WIDTH / (2 * Math.PI) / turn;
  const top = unit * Math.sqrt(base);
  return (lon, lat) => {
    const far = unit * Math.sqrt(Math.max(0, base - 2 * turn * Math.sin(lat * RAD)));
    const angle = turn * lon * RAD;
    return [far * Math.sin(angle), far * Math.cos(angle) - top];
  };
}

const PROJECTIONS: Record<Exclude<MapProjection, 'conic'>, Flat> = {
  'equal-earth': (lon, lat) => {
    const t = Math.asin(M * Math.sin(lat * RAD));
    const [t2, t6] = [t * t, t ** 6];
    const x = (lon * RAD * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
    const y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
    const unit = (WIDTH * M * A1) / (2 * Math.PI);
    return [x * unit, -y * unit];
  },
  equirectangular: (lon, lat) => [(lon / 360) * WIDTH, (-lat / 360) * WIDTH],
  mercator: (lon, lat) => {
    const limited = Math.max(-MERCATOR_LIMIT, Math.min(MERCATOR_LIMIT, lat));
    const y = Math.log(Math.tan(Math.PI / 4 + (limited * RAD) / 2));
    return [(lon / 360) * WIDTH, (-y / (2 * Math.PI)) * WIDTH];
  },
};

/** `parallels` are those of `conic`; the others have none. */
export const projectionOf = (name: MapProjection, parallels = MIDDLE_LATITUDES): Flat =>
  name === 'conic' ? conic(parallels) : PROJECTIONS[name];

/** The latitudes that the whole-world view shows. Mercator leaves out what it stretches most. */
export const latitudesOf = (name: MapProjection): [south: number, north: number] =>
  name === 'mercator' ? [-60, 84] : [-90, 90];

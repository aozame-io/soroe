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
 */
export type MapProjection = 'equal-earth' | 'equirectangular' | 'mercator';

/** The width of the whole world on the sheet, in the units of the SVG. */
export const WIDTH = 9000;

const RAD = Math.PI / 180;
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const M = Math.sqrt(3) / 2;
/** Mercator has no poles: the sheet ends here, as web maps do. */
const MERCATOR_LIMIT = 85.05113;

type Flat = (lon: number, lat: number) => Point;

const PROJECTIONS: Record<MapProjection, Flat> = {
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

export const projectionOf = (name: MapProjection): Flat => PROJECTIONS[name];

/** The latitudes that the whole-world view shows. Mercator leaves out what it stretches most. */
export const latitudesOf = (name: MapProjection): [south: number, north: number] =>
  name === 'mercator' ? [-60, 84] : [-90, 90];

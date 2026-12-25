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
 * - `mollweide`: areas keep their size, on an oval.
 * - `winkel-tripel`: nothing is kept exactly, and nothing is far off: the look of an atlas.
 * - `conic`: areas keep their size, and one country keeps its shape too, with north at the top in its
 *   middle (Albers). It is for a map of one country, whose latitudes it is fitted to.
 * - `orthographic`: the globe as it is seen from far away. One half of it is on the map.
 * - `azimuthal-equidistant`: the whole world on a disc, with every place as far from the middle, and in
 *   the direction, that it is on the globe.
 */
export type MapProjection =
  | 'equal-earth'
  | 'equirectangular'
  | 'mercator'
  | 'mollweide'
  | 'winkel-tripel'
  | 'conic'
  | 'orthographic'
  | 'azimuthal-equidistant';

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

/** The angle that Mollweide's oval is drawn by: `2t + sin(2t) = π sin(lat)`, by Newton's method. */
function mollweideAngle(lat: number): number {
  const aim = Math.PI * Math.sin(lat * RAD);
  if (Math.abs(lat) > 89.999) return (Math.sign(lat) * Math.PI) / 2;
  let t = lat * RAD;
  // oxlint-disable-next-line no-restricted-syntax -- Newton's method, for every point of a map: each round starts from the one before
  for (let round = 0; round < 12; round += 1)
    t -= (2 * t + Math.sin(2 * t) - aim) / (2 + 2 * Math.cos(2 * t));
  return t;
}

/** The disc of a round map: how large it is on the sheet, and how far from its middle it reaches. */
type Disc = {
  radius: number;
  /** In degrees: 90 is half of the globe, 180 all of it. */
  reach: number;
  /** How far from the middle a place is drawn, as a part of the radius, by the sine and the cosine of its angle from there. */
  far: (sin: number, cos: number) => number;
  /** The other way around: the angle, in radians, of what is drawn at this part of the radius. */
  angleAt: (part: number) => number;
};

type Round = 'orthographic' | 'azimuthal-equidistant';

const DISCS: Record<Round, Disc> = {
  orthographic: {
    radius: WIDTH / 4,
    reach: 90,
    // Behind the globe, on its rim
    far: (sin, cos) => (cos < 0 ? 1 : sin),
    angleAt: (part) => Math.asin(part),
  },
  'azimuthal-equidistant': {
    radius: WIDTH / 2,
    reach: 180,
    far: (sin, cos) => Math.atan2(sin, cos) / Math.PI,
    angleAt: (part) => part * Math.PI,
  },
};

const isRound = (name: MapProjection): name is Round => name in DISCS;

/** The disc of a projection that is round; the others are a sheet that is cut open at a meridian. */
export const discOf = (name: MapProjection): Disc | undefined =>
  isRound(name) ? DISCS[name] : undefined;

/**
 * The middle of a round map is a hair beside the place that is asked for. The place opposite it is the
 * whole rim of the disc, and so it is never on a border, whose corners are at round numbers.
 */
const HAIR = 0.000314;

/** The place opposite the middle of a round map: a longitude counted from the middle, and a latitude. */
export const oppositeOf = (tilt: number): Point => [180 - HAIR, -(tilt + HAIR)];

/** A round map with the latitude `tilt` in its middle. What lies behind the globe is put on its rim. */
const roundOf = ({ radius, far }: Disc, tilt: number): Flat => {
  const [sin0, cos0] = [Math.sin((tilt + HAIR) * RAD), Math.cos((tilt + HAIR) * RAD)];
  return (lon, lat) => {
    const [sin, cos] = [Math.sin(lat * RAD), Math.cos(lat * RAD)];
    const turn = (lon + HAIR) * RAD;
    const cosTurn = Math.cos(turn);
    const [x, y] = [cos * Math.sin(turn), cos0 * sin - sin0 * cos * cosTurn];
    // oxlint-disable-next-line unicorn/prefer-modern-math-apis -- called for every corner of a globe that turns, where `Math.hypot` is far slower
    const side = Math.sqrt(x * x + y * y);
    if (side === 0) return [0, 0];
    const front = sin0 * sin + cos0 * cos * cosTurn;
    const size = (radius * far(side, front)) / side;
    return [x * size, -y * size];
  };
};

const SHEETS: Record<Exclude<MapProjection, Round | 'conic'>, Flat> = {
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
  mollweide: (lon, lat) => {
    const t = mollweideAngle(lat);
    return [((lon * Math.cos(t)) / 360) * WIDTH, (-Math.sin(t) * WIDTH) / 4];
  },
  'winkel-tripel': (lon, lat) => {
    const [half, up] = [(lon * RAD) / 2, lat * RAD];
    const angle = Math.acos(Math.cos(up) * Math.cos(half));
    const spread = angle === 0 ? 1 : Math.sin(angle) / angle;
    const unit = WIDTH / (2 + Math.PI);
    return [
      ((half * 4) / Math.PI + (2 * Math.cos(up) * Math.sin(half)) / spread) * (unit / 2),
      (up + Math.sin(up) / spread) * (-unit / 2),
    ];
  },
};

/**
 * How a place is laid flat. `tilt` is the latitude in the middle, which only a round map has, and
 * `parallels` are those of `conic`.
 */
export function projectionOf(name: MapProjection, tilt = 0, parallels = MIDDLE_LATITUDES): Flat {
  if (isRound(name)) return roundOf(DISCS[name], tilt);
  return name === 'conic' ? conic(parallels) : SHEETS[name];
}

/** The place on the globe that a round map with `middle` in its middle has at `[x, y]`. Null beside the disc. */
export function placeAt(
  name: MapProjection,
  middle: { lon: number; lat: number },
  [x, y]: Point,
): Point | null {
  const disc = discOf(name);
  const far = Math.hypot(x, y);
  if (disc === undefined || far > disc.radius) return null;
  if (far === 0) return [middle.lon, middle.lat];
  const angle = disc.angleAt(far / disc.radius);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const [sin0, cos0] = [Math.sin(middle.lat * RAD), Math.cos(middle.lat * RAD)];
  const up = -y / far;
  const lat = Math.asin(Math.max(-1, Math.min(1, cos * sin0 + up * sin * cos0)));
  const lon = Math.atan2((x / far) * sin, cos0 * cos - up * sin0 * sin);
  return [middle.lon + lon / RAD, lat / RAD];
}

/** The latitudes that the whole-world view shows. Mercator leaves out what it stretches most. */
export const latitudesOf = (name: MapProjection): [south: number, north: number] =>
  name === 'mercator' ? [-60, 84] : [-90, 90];

/** The shapes of a map as they are drawn: laid flat, as SVG paths, with where each one is. */
import { decodeRings, type Point } from './codec';
import { placeRing, unwrap } from './cut';
import type { MapData, MapShape } from './data';
import { insetOf, type Inset } from './insets';
import { discOf, parallelsOf, projectionOf, type MapProjection } from './project';
import { placeOnDisc, rimOf } from './round';

/** A rectangle on the sheet. */
export type Box = { x: number; y: number; width: number; height: number };

/** One piece of a shape (an island, the mainland) on the sheet. */
export type Piece = { box: Box; size: number; middle: readonly [x: number, y: number] };

export type DrawnShape = {
  id: string;
  name: string | undefined;
  names: MapShape['names'];
  region: string | undefined;
  /** The `d` of its path. */
  path: string;
  /** Its pieces, the largest first. */
  pieces: readonly Piece[];
};

export const boxAround = (boxes: readonly Box[]): Box | null => {
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  return {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
};

type Drawn = { path: string; piece: Piece };

/**
 * A ring on the sheet as a part of a path, each corner as the step from the last. The corners are whole
 * numbers of `1 / grid`.
 */
function draw(flat: readonly (readonly [number, number])[], grid: number): Drawn | null {
  let path = '';
  let [lastX, lastY] = [0, 0];
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  let [area, sumX, sumY, count] = [0, 0, 0, 0];
  flat.forEach(([rawX, rawY], at) => {
    const [x, y] = [Math.round(rawX * grid), Math.round(rawY * grid)];
    const [nextX, nextY] = flat[(at + 1) % flat.length] ?? [rawX, rawY];
    const cross = rawX * nextY - nextX * rawY;
    area += cross;
    sumX += (rawX + nextX) * cross;
    sumY += (rawY + nextY) * cross;
    minX = Math.min(minX, rawX);
    maxX = Math.max(maxX, rawX);
    minY = Math.min(minY, rawY);
    maxY = Math.max(maxY, rawY);
    if (count > 0 && x === lastX && y === lastY) return;
    path +=
      count === 0 ? `M${x / grid} ${y / grid}` : `l${(x - lastX) / grid} ${(y - lastY) / grid}`;
    [lastX, lastY] = [x, y];
    count += 1;
  });
  if (count === 0) return null;
  const box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  // A ring too thin to have an area has its middle in the middle of its box
  const middle: [number, number] =
    Math.abs(area) < 1e-6
      ? [minX + box.width / 2, minY + box.height / 2]
      : [sumX / (3 * area), sumY / (3 * area)];
  return { path: `${path}z`, piece: { box, size: Math.abs(area) / 2, middle } };
}

/** A ring on a round map. Where its shape goes on to the rim, the rim is a part of it. */
function drawRound(
  ring: readonly Point[],
  projection: MapProjection,
  center: number,
  tilt: number,
  grid: number,
): Drawn | null {
  const placed = placeOnDisc(ring, projection, center, tilt);
  const drawn = placed === null ? null : draw(placed.corners, grid);
  const radius = discOf(projection)?.radius ?? 0;
  if (placed === null || drawn === null || !placed.isOutside) return drawn;
  const near = Math.min(...placed.corners.map(([x, y]) => Math.hypot(x, y)));
  const [x, y] = placed.corners.find((corner) => Math.hypot(...corner) === near) ?? [0, 0];
  // Halfway from its nearest corner to the rim: a place that is on the shape
  const out = (near + radius) / 2 / Math.max(1, near);
  return {
    path: rimOf(projection) + drawn.path,
    piece: {
      box: { x: -radius, y: -radius, width: 2 * radius, height: 2 * radius },
      size: Math.PI * radius ** 2 - drawn.piece.size,
      middle: [x * out, y * out],
    },
  };
}

const read = new WeakMap<MapData, Point[][][]>();

/** The rings of each shape. They are read once for a map: a globe that turns is drawn many times. */
function ringsOf(map: MapData): Point[][][] {
  const known = read.get(map);
  if (known !== undefined) return known;
  const rings = map.shapes.map((shape) => decodeRings(shape.rings, map.precision));
  read.set(map, rings);
  return rings;
}

/**
 * Every shape of `map`, laid flat by `projection` around the meridian `center`; on a round map the
 * latitude `tilt` is in the middle too. `insets` are moved on a sheet; a round map has none.
 */
export function drawShapes(
  map: MapData,
  projection: MapProjection,
  center: number,
  tilt = 0,
  insets: readonly Inset[] = [],
): DrawnShape[] {
  const sheet = projectionOf(projection, tilt, parallelsOf(map.frame));
  const isRound = discOf(projection) !== undefined;
  // A unit of the sheet is a twenty-fifth of a degree: enough for countries, too coarse for the parts
  // of one, whose outlines are written with more decimals
  const grid = 10 ** Math.max(0, map.precision - 2);
  const drawRing = (ring: readonly Point[]): (Drawn | null)[] => {
    if (isRound) return [drawRound(ring, projection, center, tilt, grid)];
    const inset = insetOf(ring, insets);
    const flat = inset?.flat ?? sheet;
    return placeRing(ring, inset?.center ?? center).map((piece) =>
      draw(
        piece.map(([lon, lat]) => flat(lon, lat)),
        grid,
      ),
    );
  };
  const rings = ringsOf(map);
  return map.shapes.map(({ id, name, names, region }, at) => {
    const drawn = (rings[at] ?? []).flatMap(drawRing).filter((ring) => ring !== null);
    return {
      id,
      name,
      names,
      region,
      path: drawn.map(({ path }) => path).join(''),
      pieces: drawn.map(({ piece }) => piece).toSorted((a, b) => b.size - a.size),
    };
  });
}

/** The area of the pieces of a ring, in square degrees. */
const areaOf = (pieces: readonly (readonly Point[])[]): number =>
  pieces.reduce((total, piece) => {
    let [sum, before] = [0, piece.at(-1)];
    piece.forEach((corner) => {
      if (before !== undefined) sum += before[0] * corner[1] - corner[0] * before[1];
      before = corner;
    });
    return total + Math.abs(sum) / 2;
  }, 0);

/** The largest ring of a shape, and its pieces on a map around its first corner. */
function largestRing(map: MapData, id: string): { ring: Point[]; pieces: Point[][] } | null {
  const shape = map.shapes.find((one) => one.id === id);
  let largest = -1;
  let found: { ring: Point[]; pieces: Point[][] } | null = null;
  // A map of someone's own may have its rings in any order
  (shape === undefined ? [] : decodeRings(shape.rings, map.precision)).forEach((ring) => {
    const pieces = placeRing(ring, ring[0]?.[0] ?? 0);
    const area = areaOf(pieces);
    if (pieces.length > 0 && area > largest) [largest, found] = [area, { ring, pieces }];
  });
  return found;
}

/** The latitudes a shape lies between, from its largest ring. */
export function latitudesIn(map: MapData, id: string): [south: number, north: number] | null {
  const found = largestRing(map, id);
  if (found === null) return null;
  let [south, north] = [Infinity, -Infinity];
  found.ring.forEach(([, lat]) => {
    [south, north] = [Math.min(south, lat), Math.max(north, lat)];
  });
  // A shape around a pole reaches to that pole
  if (unwrap(found.ring).turns !== 0) return south < 0 ? [-90, -90] : [90, 90];
  return [south, north];
}

/** The longitudes a shape lies between, as one stretch (it may go past 180), from its largest ring. */
export function longitudesOf(map: MapData, id: string): [west: number, east: number] | null {
  const found = largestRing(map, id);
  if (found === null) return null;
  const from = found.ring[0]?.[0] ?? 0;
  let [west, east] = [Infinity, -Infinity];
  found.pieces.flat().forEach(([x]) => {
    [west, east] = [Math.min(west, x), Math.max(east, x)];
  });
  return [west + from, east + from];
}

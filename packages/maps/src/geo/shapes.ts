/** The shapes of a map as they are drawn: laid flat, as SVG paths, with where each one is. */
import { decodeRings, type Point } from './codec';
import { placeRing, unwrap } from './cut';
import type { MapData } from './data';
import { discOf, projectionOf, type MapProjection } from './project';
import { placeOnDisc, rimOf } from './round';

/** A rectangle on the sheet. */
export type Box = { x: number; y: number; width: number; height: number };

/** One piece of a shape (an island, the mainland) on the sheet. */
export type Piece = { box: Box; size: number; middle: readonly [x: number, y: number] };

export type DrawnShape = {
  id: string;
  name: string | undefined;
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

/** A ring on the sheet as a part of a path, in whole numbers, each corner as the step from the last. */
function draw(flat: readonly (readonly [number, number])[]): Drawn | null {
  let path = '';
  let [lastX, lastY] = [0, 0];
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  let [area, sumX, sumY, count] = [0, 0, 0, 0];
  flat.forEach(([rawX, rawY], at) => {
    const [x, y] = [Math.round(rawX), Math.round(rawY)];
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
    path += count === 0 ? `M${x} ${y}` : `l${x - lastX} ${y - lastY}`;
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
): Drawn | null {
  const placed = placeOnDisc(ring, projection, center, tilt);
  const drawn = placed === null ? null : draw(placed.corners);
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
 * latitude `tilt` is in the middle too.
 */
export function drawShapes(
  map: MapData,
  projection: MapProjection,
  center: number,
  tilt = 0,
): DrawnShape[] {
  const flat = projectionOf(projection);
  const isRound = discOf(projection) !== undefined;
  const drawRing = (ring: readonly Point[]): (Drawn | null)[] =>
    isRound
      ? [drawRound(ring, projection, center, tilt)]
      : placeRing(ring, center).map((piece) => draw(piece.map(([lon, lat]) => flat(lon, lat))));
  const rings = ringsOf(map);
  return map.shapes.map(({ id, name, region }, at) => {
    const drawn = (rings[at] ?? []).flatMap(drawRing).filter((ring) => ring !== null);
    return {
      id,
      name,
      region,
      path: drawn.map(({ path }) => path).join(''),
      pieces: drawn.map(({ piece }) => piece).toSorted((a, b) => b.size - a.size),
    };
  });
}

/** The latitudes a shape lies between, from its largest ring. */
export function latitudesIn(map: MapData, id: string): [south: number, north: number] | null {
  const shape = map.shapes.find((one) => one.id === id);
  const [ring] = shape === undefined ? [] : decodeRings(shape.rings, map.precision);
  if (ring === undefined) return null;
  const lats = ring.map(([, lat]) => lat);
  // A shape around a pole reaches to that pole
  if (unwrap(ring).turns !== 0) return Math.min(...lats) < 0 ? [-90, -90] : [90, 90];
  return [Math.min(...lats), Math.max(...lats)];
}

/** The longitudes a shape lies between, as one stretch (it may go past 180), from its largest ring. */
export function longitudesOf(map: MapData, id: string): [west: number, east: number] | null {
  const shape = map.shapes.find((one) => one.id === id);
  if (shape === undefined) return null;
  // The rings are written largest first
  const [ring] = decodeRings(shape.rings, map.precision);
  if (ring === undefined) return null;
  const lons = placeRing(ring, ring[0]?.[0] ?? 0)
    .flat()
    .map(([x]) => x + (ring[0]?.[0] ?? 0));
  return [Math.min(...lons), Math.max(...lons)];
}

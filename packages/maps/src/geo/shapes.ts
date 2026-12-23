/** The shapes of a map as they are drawn: laid flat, as SVG paths, with where each one is. */
import { decodeRings } from './codec';
import { placeRing } from './cut';
import type { MapData, MapShape } from './data';
import { insetOf, type Inset } from './insets';
import { parallelsOf, projectionOf, type MapProjection } from './project';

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

/**
 * A ring on the sheet as a part of a path, each corner as the step from the last. The corners are whole
 * numbers of `1 / grid`.
 */
function draw(
  flat: readonly (readonly [number, number])[],
  grid: number,
): { path: string; piece: Piece } | null {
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

/** Every shape of `map`, laid flat by `projection` around the meridian `center`, with `insets` moved. */
export function drawShapes(
  map: MapData,
  projection: MapProjection,
  center: number,
  insets: readonly Inset[] = [],
): DrawnShape[] {
  const sheet = projectionOf(projection, parallelsOf(map.frame));
  // A unit of the sheet is a twenty-fifth of a degree: enough for countries, too coarse for the parts
  // of one, whose outlines are written with more decimals
  const grid = 10 ** Math.max(0, map.precision - 2);
  return map.shapes.map(({ id, name, names, region, rings }) => {
    const drawn = decodeRings(rings, map.precision)
      .flatMap((ring) => {
        const inset = insetOf(ring, insets);
        const flat = inset?.flat ?? sheet;
        return placeRing(ring, inset?.center ?? center).map((piece) =>
          draw(
            piece.map(([lon, lat]) => flat(lon, lat)),
            grid,
          ),
        );
      })
      .filter((ring) => ring !== null);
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

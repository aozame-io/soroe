/** The shapes of a map as they are drawn: laid flat, as SVG paths, with where each one is. */
import { decodeRings } from './codec';
import { placeRing } from './cut';
import type { MapData } from './data';
import { projectionOf, type MapProjection } from './project';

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

/** A ring on the sheet as a part of a path, in whole numbers, each corner as the step from the last. */
function draw(flat: readonly (readonly [number, number])[]): { path: string; piece: Piece } | null {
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

/** Every shape of `map`, laid flat by `projection` around the meridian `center`. */
export function drawShapes(map: MapData, projection: MapProjection, center: number): DrawnShape[] {
  const flat = projectionOf(projection);
  return map.shapes.map(({ id, name, region, rings }) => {
    const drawn = decodeRings(rings, map.precision)
      .flatMap((ring) => placeRing(ring, center))
      .map((piece) => draw(piece.map(([lon, lat]) => flat(lon, lat))))
      .filter((ring) => ring !== null);
    return {
      id,
      name,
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

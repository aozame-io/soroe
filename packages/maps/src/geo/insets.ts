/**
 * A part of a map drawn in an empty corner of it, as Okinawa is on most maps of Japan. The part is
 * moved on the sheet, after it is laid flat, so its shapes keep their size and their angles.
 */
import type { Point } from './codec';
import type { MapBox, MapData } from './data';
import { projectionOf, type MapProjection } from './project';

export type Inset = {
  /** What is in it, in degrees. */
  from: MapBox;
  /** How far it is moved on the sheet. */
  shift: Point;
  /** Its frame on the sheet, where it is moved to. */
  box: { x: number; y: number; width: number; height: number };
};

/** A longitude counted from the middle of the map. */
const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** The insets of `map`, laid flat by `projection` around the meridian `center`. */
export function insetsOf(map: MapData, projection: MapProjection, center: number): Inset[] {
  const flat = projectionOf(projection);
  return (map.insets ?? []).map(({ from, to: [lon, lat] }) => {
    const { west, south, east, north } = from;
    const corners = [west, east].flatMap((x) =>
      [south, north].map((y) => flat(wrap(x - center), y)),
    );
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [x, y] = flat(wrap(lon - center), lat);
    return {
      from,
      shift: [x - left, y - top],
      box: { x, y, width: Math.max(...xs) - left, height: Math.max(...ys) - top },
    };
  });
}

const NOT_MOVED: Point = [0, 0];

/** How far a ring is moved: that of the inset it is in with all its corners. */
export const shiftOf = (ring: readonly Point[], insets: readonly Inset[]): Point =>
  insets.find(({ from: { west, south, east, north } }) =>
    ring.every(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north),
  )?.shift ?? NOT_MOVED;

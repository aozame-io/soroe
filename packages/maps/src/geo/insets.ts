/**
 * A part of a map drawn in an empty corner of it, as Okinawa is on most maps of Japan and Alaska on
 * those of the United States. The part is laid flat around its own middle, so it stands upright, and
 * is then moved on the sheet.
 */
import type { Point } from './codec';
import type { MapBox, MapData } from './data';
import { parallelsOf, projectionOf, type Flat, type MapProjection } from './project';

export type Inset = {
  /** What is in it, in degrees. */
  from: MapBox;
  /** The meridian in its middle. */
  center: number;
  /** Where a place in it is on the sheet: a longitude counted from `center`, and a latitude. */
  flat: Flat;
  /** Its frame on the sheet, where it is moved to. */
  box: { x: number; y: number; width: number; height: number };
};

/** A longitude counted from the middle of the map. */
const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** Half as many degrees as a frame is wide. */
const halfOf = ({ west, east }: MapBox): number => ((((east - west) % 360) + 360) % 360) / 2;

/** The insets of `map`, on a sheet that `projection` lays flat around the meridian `center`. */
export function insetsOf(map: MapData, projection: MapProjection, center: number): Inset[] {
  const sheet = projectionOf(projection, 0, parallelsOf(map.frame));
  return (map.insets ?? []).map(({ from, to: [lon, lat], scale = 1 }) => {
    const flat = projectionOf(projection, 0, parallelsOf(from));
    const half = halfOf(from);
    // The middle too: on a cone, the edge in the south hangs down there
    const corners = [-half, 0, half].flatMap((x) =>
      [from.south, from.north].map((y) => flat(x, y)),
    );
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [x, y] = sheet(wrap(lon - center), lat);
    return {
      from,
      center: wrap(from.west + half),
      flat: (ownLon, ownLat) => {
        const [ownX, ownY] = flat(ownLon, ownLat);
        return [x + (ownX - left) * scale, y + (ownY - top) * scale];
      },
      box: {
        x,
        y,
        width: (Math.max(...xs) - left) * scale,
        height: (Math.max(...ys) - top) * scale,
      },
    };
  });
}

/** The inset that a ring is in with all its corners. */
export const insetOf = (ring: readonly Point[], insets: readonly Inset[]): Inset | undefined =>
  insets.find(({ from, center }) => {
    const half = halfOf(from);
    return ring.every(
      ([lon, lat]) =>
        Math.abs(wrap(lon - center)) <= half && lat >= from.south && lat <= from.north,
    );
  });

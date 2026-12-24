/** Places on the earth and where they are on a flat map (Web Mercator, as the tiles of the web are cut). */

/** A place, in degrees. South of the equator and west of Greenwich are below 0. */
export type GeoPoint = { latitude: number; longitude: number };

/** What the map shows: the place in its middle, and how near it is. 0 is the whole world, 18 a street corner. */
export type MapView = { center: GeoPoint; zoom: number };

/** The edges of what the map shows, in degrees. Across the 180th meridian, `west` is larger than `east`. */
export type MapBounds = { north: number; south: number; east: number; west: number };

/** A place on the flat world, which is 1 wide and 1 high, from its top left. */
export type WorldPoint = { x: number; y: number };

/** In CSS pixels. */
export type MapSize = { width: number; height: number };

/** The world is this many pixels wide at zoom 0. */
const WORLD = 512;
/** A flat map that is as high as it is wide ends here. */
const END = 85.051129;
const EARTH = 6_371_008.8;
const RADIAN = Math.PI / 180;

const within = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

/** Whether it is a place at all: data from elsewhere may have holes, texts or meters in it. */
export function isPoint(point: GeoPoint): boolean {
  const { latitude, longitude } = point;
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

/** How many pixels the whole world is wide. */
export const worldSize = (zoom: number): number => WORLD * 2 ** zoom;

export function worldOf({ latitude, longitude }: GeoPoint): WorldPoint {
  const sine = Math.sin(within(latitude, -END, END) * RADIAN);
  return {
    x: longitude / 360 + 0.5,
    y: 0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI),
  };
}

/** The other way. A place beyond the 180th meridian comes back on the other side of it. */
export function pointOf({ x, y }: WorldPoint): GeoPoint {
  const turned = x - Math.floor(x);
  return {
    latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RADIAN,
    longitude: (turned - 0.5) * 360,
  };
}

/** Where a place is in the map, from its top left. The world goes round: it is the nearest one to the middle. */
export function placeIn(at: WorldPoint, view: MapView, size: MapSize): [x: number, y: number] {
  const middle = worldOf(view.center);
  const scale = worldSize(view.zoom);
  const aside = at.x - middle.x;
  return [
    (aside - Math.round(aside)) * scale + size.width / 2,
    (at.y - middle.y) * scale + size.height / 2,
  ];
}

/** The view moved by so many pixels: what was to the right comes nearer when `x` is above 0. */
export function shifted(view: MapView, x: number, y: number): MapView {
  const middle = worldOf(view.center);
  const scale = worldSize(view.zoom);
  const center = pointOf({ x: middle.x + x / scale, y: within(middle.y + y / scale, 0, 1) });
  return { center, zoom: view.zoom };
}

export function boundsOf(view: MapView, { width, height }: MapSize): MapBounds {
  const start = shifted(view, -width / 2, -height / 2).center;
  const end = shifted(view, width / 2, height / 2).center;
  const isAll = width >= worldSize(view.zoom);
  return {
    north: start.latitude,
    south: end.latitude,
    west: isAll ? -180 : start.longitude,
    east: isAll ? 180 : end.longitude,
  };
}

/** How many meters one pixel is, at that latitude. */
export const metersPerPixel = (latitude: number, zoom: number): number =>
  (2 * Math.PI * EARTH * Math.cos(within(latitude, -END, END) * RADIAN)) / worldSize(zoom);

/** The way through the air, in meters. */
export function metersBetween(a: GeoPoint, b: GeoPoint): number {
  const north = Math.sin(((b.latitude - a.latitude) * RADIAN) / 2) ** 2;
  const east = Math.sin(((b.longitude - a.longitude) * RADIAN) / 2) ** 2;
  const part = north + Math.cos(a.latitude * RADIAN) * Math.cos(b.latitude * RADIAN) * east;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(part)));
}

/** The shortest stretch of the round world that holds them all: it may go over the 180th meridian. */
function stretch(places: readonly WorldPoint[]): [from: number, wide: number] {
  const sorted = Float64Array.from(places, ({ x }) => x).toSorted();
  const last = sorted.length - 1;
  // Round the back, from the last one to the first
  let [gap, from] = [(sorted[0] ?? 0) + 1 - (sorted[last] ?? 0), sorted[0] ?? 0];
  for (let index = 1; index <= last; index += 1) {
    const next = (sorted[index] ?? 0) - (sorted[index - 1] ?? 0);
    if (next > gap) [gap, from] = [next, sorted[index] ?? 0];
  }
  return [from, 1 - gap];
}

export type FitOptions = { size: MapSize; padding: number; maxZoom: number };

/** The nearest view with all these places in it. Undefined for no places. */
export function viewOf(
  places: readonly WorldPoint[],
  { size, padding, maxZoom }: FitOptions,
): MapView | undefined {
  if (places.length === 0) return undefined;
  const [from, wide] = stretch(places);
  let [top, bottom] = [Infinity, -Infinity];
  for (const { y } of places) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const room = (length: number): number => Math.max(1, length - 2 * padding);
  const scale = Math.min(room(size.width) / wide, room(size.height) / (bottom - top));
  return {
    center: pointOf({ x: from + wide / 2, y: (top + bottom) / 2 }),
    // Dividing by 0 is a single place: as near as it may be
    zoom: within(Math.log2(scale / WORLD), 0, maxZoom),
  };
}

/** To a tenth of a meter: a place that was pressed is not known better, and is easier to read. */
export function rounded({ latitude, longitude }: GeoPoint): GeoPoint {
  return { latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) };
}

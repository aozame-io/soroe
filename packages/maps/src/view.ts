/** What part of the map is in the frame: the whole world, a part of it, or one country. */
import type { MapBox, MapData } from './geo/data';
import {
  discOf,
  latitudesOf,
  projectionOf,
  type MapProjection,
  type Parallels,
} from './geo/project';
import {
  boxAround,
  latitudesIn,
  longitudesOf,
  type Box,
  type DrawnShape,
  type Piece,
} from './geo/shapes';

/** A place: longitude, then latitude, in degrees. */
export type MapPlace = readonly [lon: number, lat: number];

export type MapRegion =
  | 'africa'
  | 'antarctica'
  | 'asia'
  | 'europe'
  | 'north-america'
  | 'oceania'
  | 'south-america';

/**
 * What the frame is fitted to: a part of the world by its name, one shape by its code, several
 * shapes, a frame in degrees, or a part that the map itself names (`kanto` on the map of Japan).
 */
export type MapFocus = MapRegion | (string & {}) | readonly string[] | MapBox;

/**
 * The frame of each part of the world. They are frames for looking, not lists of members: the frame
 * of Europe ends at the Urals, although the data counts all of Russia in Europe.
 */
const REGIONS: Record<MapRegion, MapBox> = {
  africa: { west: -20, south: -36, east: 53, north: 38 },
  antarctica: { west: -180, south: -90, east: 180, north: -60 },
  asia: { west: 25, south: -11, east: 150, north: 56 },
  europe: { west: -25, south: 34, east: 45, north: 72 },
  'north-america': { west: -170, south: 7, east: -50, north: 84 },
  oceania: { west: 110, south: -48, east: -150, north: 5 },
  'south-america': { west: -83, south: -56, east: -33, north: 14 },
};

const isBox = (focus: MapFocus): focus is MapBox => typeof focus === 'object' && 'west' in focus;

const isRegion = (name: string): name is MapRegion => name in REGIONS;

export const regionOf = (focus: MapFocus | undefined): MapRegion | null =>
  typeof focus === 'string' && isRegion(focus) ? focus : null;

/** The frame a map comes with, with the parts in it that a sheet has in an inset and a globe has not. */
function wholeOf({ frame, insets = [] }: MapData): MapBox | undefined {
  if (frame === undefined) return undefined;
  // Counted from the middle of the frame, so that a part across 180° is beside it
  const middle = frame.west + spanOf(frame) / 2;
  const boxes = [frame, ...insets.map(({ from }) => from)];
  const wests = boxes.map(({ west }) => wrap(west - middle));
  const easts = boxes.map((box, at) => (wests[at] ?? 0) + spanOf(box));
  return {
    west: middle + Math.min(...wests),
    south: Math.min(...boxes.map(({ south }) => south)),
    east: middle + Math.max(...easts),
    north: Math.max(...boxes.map(({ north }) => north)),
  };
}

/**
 * The focus as this map understands it: without one, the frame the map comes with; and the name of a
 * part that only this map has (its `region`) is the shapes in that part.
 */
export function focusOn(
  map: MapData,
  focus: MapFocus | undefined,
  isRound = false,
): MapFocus | undefined {
  if (focus === undefined) return isRound ? wholeOf(map) : map.frame;
  if (typeof focus !== 'string' || isRegion(focus) || map.shapes.some(({ id }) => id === focus))
    return focus;
  const members = map.shapes.filter(({ region }) => region === focus).map(({ id }) => id);
  return members.length === 0 ? focus : members;
}

/** The codes that a focus names, if it names any. */
export function idsOf(focus: MapFocus | undefined): readonly string[] | null {
  if (focus === undefined || isBox(focus) || regionOf(focus) !== null) return null;
  return typeof focus === 'string' ? [focus] : focus;
}

const frameOf = (focus: MapFocus | undefined): MapBox | null => {
  if (focus === undefined) return null;
  if (isBox(focus)) return focus;
  const region = regionOf(focus);
  return region === null ? null : REGIONS[region];
};

/** A longitude as the same place between -180 and 180. */
export const wrap = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** How wide a frame is in degrees: all the way around when both ends are the same place. */
const spanOf = ({ west, east }: MapBox): number => (((east - west) % 360) + 360) % 360 || 360;

/**
 * The meridian in the middle of the map. Said as a number or as the code of a shape, it is that.
 * Left out, it is the middle of what is in focus, so that a country at the edge of the usual world
 * map (New Zealand, Fiji, Alaska) is whole; without a focus it is Greenwich.
 */
export function centerOf(
  map: MapData,
  center: number | string | MapPlace | undefined,
  focus: MapFocus | undefined,
): number {
  const middle = (ids: readonly string[]): number | null => {
    const stretch = ids.reduce<[number, number] | null>((all, id) => {
      const own = longitudesOf(map, id);
      if (own === null || all === null) return all ?? own;
      // The copy of this shape that is nearest to the others
      const turn = Math.round(((all[0] + all[1]) / 2 - (own[0] + own[1]) / 2) / 360) * 360;
      return [Math.min(all[0], own[0] + turn), Math.max(all[1], own[1] + turn)];
    }, null);
    return stretch === null ? null : (stretch[0] + stretch[1]) / 2;
  };
  const found = ((): number | null => {
    if (typeof center === 'number') return center;
    if (typeof center === 'string') return middle([center]);
    if (center !== undefined) return center[0];
    const frame = frameOf(focus);
    if (frame !== null) return spanOf(frame) === 360 ? 0 : frame.west + spanOf(frame) / 2;
    const ids = idsOf(focus);
    return ids === null ? 0 : middle(ids);
  })();
  return Number.isFinite(found) ? Number(wrap(found ?? 0).toFixed(2)) : 0;
}

/**
 * The latitude in the middle of a round map: that of the place or the country said in `center`, else
 * the middle of what is in focus, else the equator.
 */
export function tiltOf(
  map: MapData,
  center: number | string | MapPlace | undefined,
  focus: MapFocus | undefined,
): number {
  const middle = (ids: readonly string[]): number => {
    const lats = ids.flatMap((id) => latitudesIn(map, id) ?? []);
    return lats.length === 0 ? 0 : (Math.min(...lats) + Math.max(...lats)) / 2;
  };
  const found = ((): number => {
    if (typeof center === 'number') return 0;
    if (typeof center === 'string') return middle([center]);
    if (center !== undefined) return center[1];
    const frame = frameOf(focus);
    if (frame === null) return middle(idsOf(focus) ?? []);
    const { south, north } = frame;
    // A frame all around the globe that is on one side of the equator is seen from its pole
    if (spanOf(frame) === 360 && south * north > 0) return south < 0 ? -90 : 90;
    return (south + north) / 2;
  })();
  return Number.isFinite(found) ? Math.max(-90, Math.min(90, Number(found.toFixed(2)))) : 0;
}

/** A frame in degrees as a rectangle on the sheet: the box around its edges, which may be curved. */
function boxOf(
  frame: MapBox,
  projection: MapProjection,
  center: number,
  tilt: number,
  parallels?: Parallels,
): Box | null {
  const flat = projectionOf(projection, tilt, parallels);
  const span = spanOf(frame);
  // Where the frame would go over the edge of the sheet, it ends there
  const west = span === 360 ? -180 : wrap(frame.west - center);
  const east = Math.min(180, west + span);
  const STEPS = 16;
  const corners = Array.from({ length: STEPS + 1 }, (_, at) => at / STEPS).flatMap((part) => {
    const [lon, lat] = [
      west + (east - west) * part,
      frame.south + (frame.north - frame.south) * part,
    ];
    return [flat(lon, frame.south), flat(lon, frame.north), flat(west, lat), flat(east, lat)];
  });
  return boxAround(corners.map(([x, y]) => ({ x, y, width: 0, height: 0 })));
}

/** How far two boxes are apart: 0 when they touch or overlap. */
function gap(a: Box, b: Box): number {
  const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
  const dy = Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height));
  return Math.hypot(dx, dy);
}

/**
 * The largest piece of a shape and what lies close to it: the pieces within a tenth of its size,
 * and the pieces close to those. France without French Guiana, the United States without Alaska
 * and Hawaii.
 */
export function mainPieces(pieces: readonly Piece[]): Piece[] {
  const [largest, ...rest] = pieces;
  if (largest === undefined) return [];
  const near = Math.hypot(largest.box.width, largest.box.height) / 10;
  const main = [largest];
  let left = rest;
  // oxlint-disable-next-line no-restricted-syntax -- goes on while pieces are found that are near the ones already in
  for (;;) {
    const found = left.filter((piece) => main.some((one) => gap(one.box, piece.box) <= near));
    if (found.length === 0) return main;
    main.push(...found);
    left = left.filter((piece) => !found.includes(piece));
  }
}

/** The whole world on the sheet. */
export function worldBox(projection: MapProjection, parallels?: Parallels): Box {
  const disc = discOf(projection);
  if (disc !== undefined) {
    // A little air, so that the line around the disc is whole
    const radius = disc.radius * 1.005;
    return { x: -radius, y: -radius, width: 2 * radius, height: 2 * radius };
  }
  const [south, north] = latitudesOf(projection);
  return (
    boxOf({ west: -180, south, east: 180, north }, projection, 0, 0, parallels) ?? {
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    }
  );
}

/** A little air around what is in focus, so that a coast does not lie on the frame. */
function padded(box: Box, world: Box): Box {
  const pad = Math.max(box.width, box.height, world.width / 400) * 0.04;
  return {
    x: box.x - pad,
    y: box.y - pad,
    width: box.width + 2 * pad,
    height: box.height + 2 * pad,
  };
}

/** The rectangle of the sheet that the map shows. */
export function frameBox(
  shapes: readonly DrawnShape[],
  projection: MapProjection,
  center: number,
  focus: MapFocus | undefined,
  fit: 'all' | 'main',
  tilt = 0,
  parallels?: Parallels,
): Box {
  const world = worldBox(projection, parallels);
  const frame = frameOf(focus);
  if (frame !== null) {
    const box = boxOf(frame, projection, center, tilt, parallels);
    return box === null || (spanOf(frame) === 360 && frame.north - frame.south >= 150)
      ? world
      : padded(box, world);
  }
  const ids = idsOf(focus);
  if (ids === null) return world;
  const pieces = shapes
    .filter(({ id }) => ids.includes(id))
    .flatMap((shape) => (fit === 'main' ? mainPieces(shape.pieces) : shape.pieces));
  const box = boxAround(pieces.map((piece) => piece.box));
  return box === null ? world : padded(box, world);
}

/** The frame made wider or higher, around its middle, until it has this shape. */
export function shaped(frame: Box, aspect: number): Box {
  const width = Math.max(frame.width, frame.height * aspect);
  const height = width / aspect;
  return {
    x: frame.x - (width - frame.width) / 2,
    y: frame.y - (height - frame.height) / 2,
    width,
    height,
  };
}

/** One shape or several: the ones that are chosen. */
export const listOf = (selected: string | readonly string[] | undefined): readonly string[] => {
  if (selected === undefined) return [];
  return typeof selected === 'string' ? [selected] : selected;
};

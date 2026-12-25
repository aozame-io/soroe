/**
 * A ring of an outline, placed on a map whose middle is any meridian. The map is cut open on the far
 * side of the globe (180° from the middle); a ring that lies across the cut becomes a piece at each
 * edge, and neither is stretched over the sheet.
 */
import type { Point } from './codec';

type Corner = [x: number, y: number];

/**
 * The ring as one line without jumps: where the longitude goes from 179 to -179, it goes on to 181.
 * `turns` is how often the ring goes around the globe before it closes: 0, except for a ring around
 * a pole (Antarctica), which is 1 or -1.
 */
export function unwrap(ring: readonly Point[]): { corners: Corner[]; turns: number } {
  const corners: Corner[] = [];
  let shift = 0;
  let before: number | null = null;
  ring.forEach(([lon, lat]) => {
    if (before !== null && lon - before > 180) shift -= 360;
    if (before !== null && lon - before < -180) shift += 360;
    corners.push([lon + shift, lat]);
    before = lon;
  });
  const [first, last] = [corners.at(0), corners.at(-1)];
  if (first === undefined || last === undefined) return { corners, turns: 0 };
  return { corners, turns: Math.round((last[0] - first[0]) / 360) };
}

/** A ring around a pole, closed along that pole: the land between its coast and the edge of the sheet. */
export function closedAtPole(corners: Corner[], turns: number): Corner[] {
  const first = corners.at(0);
  if (first === undefined) return corners;
  const sum = corners.reduce((total, [, lat]) => total + lat, 0);
  const pole = sum < 0 ? -90 : 90;
  const end = first[0] + turns * 360;
  return [...corners, [end, first[1]], [end, pole], [first[0], pole]];
}

/** What of the ring is on one side of the meridian `edge` (`keep` says which), cut straight there. */
function clip(corners: readonly Corner[], edge: number, keep: 1 | -1): Corner[] {
  const result: Corner[] = [];
  const isIn = ([x]: Corner): boolean => (x - edge) * keep <= 0;
  corners.forEach((corner, at) => {
    const before = corners.at(at - 1) ?? corner;
    if (isIn(corner) !== isIn(before)) {
      const part = (edge - before[0]) / (corner[0] - before[0]);
      result.push([edge, before[1] + (corner[1] - before[1]) * part]);
    }
    if (isIn(corner)) result.push(corner);
  });
  return result;
}

/**
 * A side that runs along the edge of the sheet gets a corner every degree: on a projection whose
 * edges are curved, the side follows the curve.
 */
function alongEdge(corners: readonly Corner[]): Corner[] {
  const result: Corner[] = [];
  corners.forEach((corner, at) => {
    const before = corners.at(at - 1) ?? corner;
    const isEdge = Math.abs(corner[0]) === 180 && corner[0] === before[0];
    const steps = isEdge ? Math.floor(Math.abs(corner[1] - before[1])) : 0;
    const between = Array.from({ length: Math.max(0, steps - 1) }, (_, i): Corner => {
      const step = i + 1;
      return [corner[0], before[1] + ((corner[1] - before[1]) * step) / steps];
    });
    result.push(...between, corner);
  });
  return result;
}

/**
 * The pieces of a ring on a map with `center` as its middle meridian: longitudes counted from the
 * middle, all within -180 and 180. Most rings give one piece, a ring across the cut gives two.
 */
export function placeRing(ring: readonly Point[], center: number): Corner[][] {
  if (ring.length === 0) return [];
  const { corners: line, turns } = unwrap(ring);
  // The land around a pole is written on for some turns, so that it is one piece from edge to edge
  const around = [-2, -1, 0, 1, 2].flatMap((turn) =>
    line.map(([x, y]): Corner => [x + turn * turns * 360, y]),
  );
  const corners = (turns === 0 ? line : closedAtPole(around, turns * 5)).map(([x, y]): Corner => [
    x - center,
    y,
  ]);
  let [min, max] = [Infinity, -Infinity];
  corners.forEach(([x]) => {
    min = Math.min(min, x);
    max = Math.max(max, x);
  });
  const pieces: Corner[][] = [];
  // Every copy of the ring, 360° apart, that reaches into the sheet
  const [from, to] =
    turns === 0 ? [Math.floor((-180 - max) / 360) + 1, Math.ceil((180 - min) / 360) - 1] : [0, 0];
  // oxlint-disable-next-line no-restricted-syntax -- `from` and `to` are places on the globe, not a list
  for (let copy = from; copy <= Math.max(from, to); copy += 1) {
    const moved = corners.map(([x, y]): Corner => [x + copy * 360, y]);
    const isInside = min + copy * 360 >= -180 && max + copy * 360 <= 180;
    const piece = isInside ? moved : clip(clip(moved, -180, -1), 180, 1);
    if (piece.length >= 3) pieces.push(turns === 0 && isInside ? piece : alongEdge(piece));
  }
  return pieces;
}

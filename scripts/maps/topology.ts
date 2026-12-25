/**
 * Shapes that share their borders, made simpler without tearing them apart. Natural Earth gives two
 * neighbors the same corners along their border, so a border is found by its corners: it is
 * simplified once, for both.
 */
import { sizeOf, type Ring } from './shapefile';

type Corner = Ring[number];

const keyOf = ([lon, lat]: Corner): string => `${lon} ${lat}`;

/** The corners of a ring without the last one, where it repeats the first. */
function opened(ring: Ring): Ring {
  const [first, last] = [ring.at(0), ring.at(-1)];
  const isClosed = first !== undefined && last !== undefined && keyOf(first) === keyOf(last);
  return isClosed ? ring.slice(0, -1) : ring;
}

/**
 * The outline around several shapes, without the borders between them. A shapefile writes the land to
 * the right of its line, so two neighbors go along their border in opposite directions.
 */
export function merged(rings: readonly Ring[]): Ring[] {
  const sides = new Map<string, { from: Corner; to: Corner }>();
  rings.map(opened).forEach((ring) => {
    ring.forEach((from, at) => {
      const to = ring[(at + 1) % ring.length] ?? from;
      const [a, b] = [keyOf(from), keyOf(to)];
      if (!sides.delete(`${b}|${a}`) && a !== b) sides.set(`${a}|${b}`, { from, to });
    });
  });
  const next = new Map<string, Corner[]>();
  sides.forEach(({ from, to }) => {
    next.set(keyOf(from), [...(next.get(keyOf(from)) ?? []), to]);
  });
  const result: Ring[] = [];
  sides.forEach(({ from }) => {
    const ring: Ring = [];
    let corner: Corner | undefined = next.has(keyOf(from)) ? from : undefined;
    // oxlint-disable-next-line no-restricted-syntax -- 辺を 1 本たどるごとに、次の角が決まる
    while (corner !== undefined) {
      const key = keyOf(corner);
      const to: Corner | undefined = next.get(key)?.pop();
      if (to !== undefined) ring.push(corner);
      corner = to;
    }
    if (ring.length > 2) result.push(ring);
  });
  return result;
}

/** How far a corner is from the line between two others, in degrees of latitude. */
function offLine([x, y]: Corner, [ax, ay]: Corner, [bx, by]: Corner): number {
  const narrow = Math.cos((y * Math.PI) / 180);
  const [dx, dy, px, py] = [(bx - ax) * narrow, by - ay, (x - ax) * narrow, y - ay];
  const length = dx * dx + dy * dy;
  const part = length === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / length));
  return Math.hypot(px - part * dx, py - part * dy);
}

/** A line with only the corners that are further than `tolerance` from it (Douglas and Peucker). */
function simpler(line: Ring, tolerance: number): Ring {
  const [first, last] = [line.at(0), line.at(-1)];
  if (first === undefined || last === undefined || line.length < 3) return line;
  let [far, most] = [0, -1];
  line.forEach((corner, at) => {
    const off = at === 0 || at === line.length - 1 ? -1 : offLine(corner, first, last);
    if (off > most) [far, most] = [at, off];
  });
  // A line that ends where it began keeps its far end, or it would be a point
  const isLoop = keyOf(first) === keyOf(last);
  if (most <= tolerance && !isLoop) return [first, last];
  return [
    ...simpler(line.slice(0, far + 1), tolerance).slice(0, -1),
    ...simpler(line.slice(far), tolerance),
  ];
}

/** The same line from the same end for both neighbors, so that both get the same corners. */
function simplerForBoth(line: Ring, tolerance: number): Ring {
  const [there, back] = [line.map(keyOf).join(' '), line.toReversed().map(keyOf).join(' ')];
  return there <= back
    ? simpler(line, tolerance)
    : simpler(line.toReversed(), tolerance).toReversed();
}

/**
 * The shapes with fewer corners: none is moved, and what is left out is within `tolerance` degrees of
 * the line that stays. Where three lines meet, the corner stays. Rings smaller than `smallest` square
 * degrees go, but never the largest ring of a shape.
 */
export function simplified(
  shapes: readonly (readonly Ring[])[],
  { tolerance, smallest }: { tolerance: number; smallest: number },
): Ring[][] {
  const beside = new Map<string, Set<string>>();
  shapes
    .flat()
    .map(opened)
    .forEach((ring) => {
      ring.forEach((corner, at) => {
        const near = beside.get(keyOf(corner)) ?? new Set();
        [ring.at(at - 1), ring[(at + 1) % ring.length]].forEach((other) => {
          if (other !== undefined) near.add(keyOf(other));
        });
        beside.set(keyOf(corner), near);
      });
    });
  const isMeeting = (corner: Corner): boolean => beside.get(keyOf(corner))?.size !== 2;

  const simplerRing = (whole: Ring): Ring => {
    const ring = opened(whole);
    const meeting = ring.findIndex(isMeeting);
    const lowest = ring.reduce(
      (best, corner, at) => (keyOf(corner) < keyOf(ring[best] ?? corner) ? at : best),
      0,
    );
    const start = meeting === -1 ? lowest : meeting;
    const turned = [...ring.slice(start), ...ring.slice(0, start + 1)];
    const result: Ring = [];
    let line: Ring = [];
    turned.forEach((corner, at) => {
      line.push(corner);
      if (at === 0 || (at < turned.length - 1 && !isMeeting(corner))) return;
      result.push(...simplerForBoth(line, tolerance).slice(0, -1));
      line = [corner];
    });
    return result;
  };
  return shapes.map((rings) =>
    rings
      .toSorted((a, b) => sizeOf(b) - sizeOf(a))
      .filter((ring, at) => at === 0 || sizeOf(ring) > smallest)
      .map(simplerRing)
      .filter((ring) => ring.length > 2),
  );
}

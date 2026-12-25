/**
 * Pins that lie close together become one, with their number on it. It depends on the zoom only, not on
 * what is in sight, so nothing jumps while the map is moved. The time it takes grows with the number of
 * pins and not with how they lie: each looks only at the few groups around it.
 */
import { worldSize, type MapSize, type MapView, type WorldPoint, placeIn } from './point';

export type PinGroup = {
  /** The same as long as the same pins are in it. */
  key: string;
  /** Which pins, by their place in the list. */
  members: number[];
  /** The middle of them. */
  at: WorldPoint;
};

/** Pins nearer to each other than this many pixels are drawn as one. */
export const NEAR = 48;

/** The groups at a zoom, which is taken as a whole number. `near` 0 keeps every pin apart. */
export function groupsOf(places: readonly WorldPoint[], zoom: number, near = NEAR): PinGroup[] {
  if (near <= 0) return places.map((at, index) => ({ key: `${index}`, members: [index], at }));
  const reach = near / worldSize(Math.floor(zoom));
  /** The groups whose first pin is in a square of `reach`. No two first pins are nearer than that. */
  const squares = new Map<string, { first: WorldPoint; members: number[] }[]>();
  const found: { first: WorldPoint; members: number[] }[] = [];
  places.forEach((at, index) => {
    const [column, row] = [Math.floor(at.x / reach), Math.floor(at.y / reach)];
    let [best, least] = [undefined as number[] | undefined, reach];
    // This square and the 8 around it
    [column - 1, column, column + 1].forEach((x) => {
      [row - 1, row, row + 1].forEach((y) => {
        squares.get(`${x}:${y}`)?.forEach(({ first, members }) => {
          const away = Math.hypot(first.x - at.x, first.y - at.y);
          if (away < least) [best, least] = [members, away];
        });
      });
    });
    if (best === undefined) {
      const group = { first: at, members: [index] };
      found.push(group);
      const square = `${column}:${row}`;
      const there = squares.get(square);
      if (there === undefined) squares.set(square, [group]);
      else there.push(group);
    } else best.push(index);
  });
  return found.map(({ members }) => {
    let [x, y] = [0, 0];
    members.forEach((index) => {
      x += places[index]?.x ?? 0;
      y += places[index]?.y ?? 0;
    });
    return {
      key: `${members[0] ?? 0}-${members.length}`,
      members,
      at: { x: x / members.length, y: y / members.length },
    };
  });
}

/** Those in sight and a little around it, from the top left on: the order the keyboard goes in. */
export function groupsIn(
  groups: readonly PinGroup[],
  view: MapView,
  size: MapSize,
  around = NEAR,
): PinGroup[] {
  const seen: { group: PinGroup; x: number; y: number }[] = [];
  groups.forEach((group) => {
    const [x, y] = placeIn(group.at, view, size);
    if (x > -around && y > -around && x < size.width + around && y < size.height + around)
      seen.push({ group, x, y });
  });
  return seen.toSorted((a, b) => a.y - b.y || a.x - b.x).map(({ group }) => group);
}

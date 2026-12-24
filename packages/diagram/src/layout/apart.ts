/** Moves boxes that lie on each other apart, and no further than they have to go. */
import type { Point } from '../canvas/geometry';
import type { Places, Size } from './graph';

const ROUNDS = 60;

/** Each two that are closer than `gap`, across and down. Gone through from the left, most need not be looked at. */
function* closePairs(
  sizes: readonly Size[],
  places: readonly Point[],
  gap: number,
): Generator<{ a: number; b: number; x: number; y: number }> {
  const left = (i: number): number => (places[i]?.x ?? 0) - (sizes[i]?.width ?? 0) / 2;
  const order = [...places.keys()].toSorted((a, b) => left(a) - left(b));
  let open: number[] = [];
  for (const b of order) {
    open = open.filter((a) => left(a) + (sizes[a]?.width ?? 0) + gap > left(b));
    for (const a of open) {
      const [p, q, s, t] = [places[a], places[b], sizes[a], sizes[b]];
      if (p === undefined || q === undefined || s === undefined || t === undefined) continue;
      const x = (s.width + t.width) / 2 + gap - Math.abs(p.x - q.x);
      const y = (s.height + t.height) / 2 + gap - Math.abs(p.y - q.y);
      if (x > 1e-6 && y > 1e-6) yield { a, b, x, y };
    }
    open.push(b);
  }
}

export function apart(sizes: readonly Size[], from: readonly Point[], gap: number): Places {
  const places = from.map(({ x, y }) => ({ x, y }));
  for (let round = 0; round < ROUNDS; round += 1) {
    let isDone = true;
    for (const { a, b, x, y } of closePairs(sizes, places, gap)) {
      isDone = false;
      const [p, q] = [places[a], places[b]];
      if (p === undefined || q === undefined) continue;
      // The shorter way, each by half
      if (x < y) {
        const by = p.x <= q.x ? x / 2 : -x / 2;
        p.x -= by;
        q.x += by;
      } else {
        const by = p.y <= q.y ? y / 2 : -y / 2;
        p.y -= by;
        q.y += by;
      }
    }
    if (isDone) return places;
  }
  return inTurn(sizes, places, gap);
}

/** For a crowd that finds no rest: one after another, each goes down until it is free. */
function inTurn(sizes: readonly Size[], places: Places, gap: number): Places {
  const done: number[] = [];
  for (const i of [...places.keys()].toSorted(
    (a, b) => (places[a]?.y ?? 0) - (places[b]?.y ?? 0),
  )) {
    const [p, s] = [places[i], sizes[i]];
    if (p === undefined || s === undefined) continue;
    const lowest = done.flatMap((other) => {
      const [q, t] = [places[other], sizes[other]];
      if (q === undefined || t === undefined) return [];
      const isBeside = Math.abs(p.x - q.x) >= (s.width + t.width) / 2 + gap - 1e-6;
      return isBeside ? [] : [{ y: q.y, room: (s.height + t.height) / 2 + gap }];
    });
    let { y } = p;
    for (const one of lowest.toSorted((a, b) => a.y - a.room - (b.y - b.room)))
      if (y > one.y - one.room && y < one.y + one.room) y = one.y + one.room;
    places[i] = { x: p.x, y };
    done.push(i);
  }
  return places;
}

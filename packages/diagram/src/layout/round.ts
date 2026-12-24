/** Layouts around a middle: rings around the one that all begins with, and one circle. */
import { GAP, inParts, neighborsIn, walkFrom, type Graph, type Places, type Size } from './graph';

const TURN = 2 * Math.PI;
const across = ({ width, height }: Size): number => Math.hypot(width, height);
const on = (radius: number, angle: number) => ({
  x: radius * Math.cos(angle),
  y: radius * Math.sin(angle),
});

/** The one that the most can be come to from, over lines in their own way; of those, the one with the most lines. */
function rootOf({ nodes, edges }: Graph): number {
  const next: number[][] = nodes.map(() => []);
  const isEnd = new Set<number>();
  for (const [from, to] of edges) {
    next[from]?.push(to);
    if (from !== to) isEnd.add(to);
  }
  const starts = [...nodes.keys()].filter((node) => !isEnd.has(node));
  let best = { node: 0, reach: 0, lines: 0 };
  for (const node of starts.length === 0 ? nodes.keys() : starts) {
    const lines = next[node]?.length ?? 0;
    // On a circle all can be come to from everywhere
    const reach = starts.length === 0 ? 0 : walkFrom([node], next).order.length;
    if (reach > best.reach || (reach === best.reach && lines > best.lines))
      best = { node, reach, lines };
  }
  return best.node;
}

/** Rings around the root. Each gets as much of the ring as what follows it needs. */
export const radial = (graph: Graph): Places =>
  inParts(graph, (part) => {
    const root = rootOf(part);
    const { order, depth, before } = walkFrom([root], neighborsIn(part));
    const sizeOf = (node: number): number => across(part.nodes[node] ?? { width: 0, height: 0 });
    /** The room that each and all behind it take, side by side. */
    const room = new Map<number, number>();
    const inner = new Map<number, number>();
    const most: number[] = [];
    for (const node of order.toReversed()) {
      const own = Math.max(sizeOf(node) + GAP, inner.get(node) ?? 0);
      room.set(node, own);
      const parent = before.get(node);
      if (parent !== undefined) inner.set(parent, (inner.get(parent) ?? 0) + own);
      const ring = depth.get(node) ?? 0;
      most[ring] = Math.max(most[ring] ?? 0, sizeOf(node));
    }
    const whole = inner.get(root) ?? 0;
    // Two beside each other are as far apart as the straight way between them, which is shorter than the ring
    const first = order.filter((node) => depth.get(node) === 1).map((node) => room.get(node) ?? 0);
    const pair = Math.min(
      whole,
      Math.max(0, ...first.map((own, i) => own + (first.at(i - 1) ?? 0))),
    );
    const least = pair === 0 ? 0 : pair / (4 * Math.sin((TURN / 4) * (pair / whole)));
    const radii: number[] = [0];
    for (let ring = 1; ring < most.length; ring += 1) {
      const apart = ((most[ring - 1] ?? 0) + (most[ring] ?? 0)) / 2 + GAP;
      radii[ring] = Math.max((radii[ring - 1] ?? 0) + apart, ring === 1 ? least : 0);
    }
    const places: Places = [];
    /** Where the part of the ring begins that is still free behind each. */
    const free = new Map([[root, -TURN / 4]]);
    for (const node of order) {
      const parent = before.get(node);
      const start = free.get(parent ?? root) ?? 0;
      const turn = parent === undefined ? TURN : (TURN * (room.get(node) ?? 0)) / whole;
      if (parent !== undefined) {
        free.set(parent, start + turn);
        free.set(node, start);
      }
      places[node] = on(radii[depth.get(node) ?? 0] ?? 0, start + turn / 2);
    }
    return places;
  });

/** How much of a circle each takes that reaches so far around its middle. */
const turnsOn = (radius: number, reaches: readonly number[]): number[] =>
  reaches.map((reach) => 2 * Math.asin(Math.min(1, reach / radius)));
const sum = (numbers: readonly number[]): number => numbers.reduce((all, one) => all + one, 0);

/** The smallest circle on which all have room beside each other. */
function radiusFor(reaches: readonly number[]): number {
  let least = Math.max(...reaches);
  if (sum(turnsOn(least, reaches)) <= TURN) return least;
  // On one of this size even the straight ways between them are long enough
  let most = sum(reaches);
  for (let i = 0; i < 40; i += 1) {
    const radius = (least + most) / 2;
    if (sum(turnsOn(radius, reaches)) > TURN) least = radius;
    else most = radius;
  }
  return most;
}

/** One circle, on which what is joined is near each other. */
export const circle = (graph: Graph): Places =>
  inParts(graph, (part) => {
    if (part.nodes.length < 2) return part.nodes.map(() => ({ x: 0, y: 0 }));
    const { order } = walkFrom([rootOf(part)], neighborsIn(part));
    const reaches = order.map(
      (node) => (across(part.nodes[node] ?? { width: 0, height: 0 }) + GAP) / 2,
    );
    const radius = radiusFor(reaches);
    const turns = turnsOn(radius, reaches);
    const wider = TURN / sum(turns);
    const places: Places = [];
    let angle = -TURN / 4 - ((turns[0] ?? 0) * wider) / 2;
    for (const [i, node] of order.entries()) {
      const own = (turns[i] ?? 0) * wider;
      places[node] = on(radius, angle + own / 2);
      angle += own;
    }
    return places;
  });

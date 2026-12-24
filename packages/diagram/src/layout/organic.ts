/** Things that are joined pull each other, and all push each other away, until they are at rest: groups show by themselves. */
import type { Point } from '../canvas/geometry';
import { calculated } from '../engine/engine';
import { apart } from './apart';
import { GAP, inParts, neighborsIn, walkFrom, type Graph, type Places } from './graph';

const ROUNDS = 120;

/** One round, each with each. The program in Rust does the same, and takes together what is far away. */
function moved(places: Places, edges: Graph['edges'], rest: number, most: number): Places {
  const by = places.map(({ x, y }) => {
    const sum = { x: 0, y: 0 };
    for (const other of places) {
      const [dx, dy] = [x - other.x, y - other.y];
      const push = (rest * rest) / Math.max(1, dx * dx + dy * dy);
      sum.x += dx * push;
      sum.y += dy * push;
    }
    return sum;
  });
  for (const [from, to] of edges) {
    const [a, b, byA, byB] = [places[from], places[to], by[from], by[to]];
    if (a === undefined || b === undefined || byA === undefined || byB === undefined) continue;
    const pull = Math.hypot(a.x - b.x, a.y - b.y) / rest;
    const [dx, dy] = [(a.x - b.x) * pull, (a.y - b.y) * pull];
    byA.x -= dx;
    byA.y -= dy;
    byB.x += dx;
    byB.y += dy;
  }
  return places.map(({ x, y }, i) => {
    const { x: dx, y: dy } = by[i] ?? { x: 0, y: 0 };
    const long = Math.hypot(dx, dy);
    const part = long > most ? most / long : 1;
    return { x: x + dx * part, y: y + dy * part };
  });
}

/** Without WebAssembly: the same groups, and with many things a wait. */
export function settled(start: readonly Point[], edges: Graph['edges'], rest: number): Places {
  let places = [...start];
  for (let round = 0; round < ROUNDS; round += 1)
    places = moved(places, edges, rest, (rest * (1 - round / ROUNDS)) / 2);
  return places;
}

function atRest(graph: Graph): Places {
  const { nodes, edges } = graph;
  const sizes = nodes.map(({ width, height }) => Math.hypot(width, height));
  /** How far apart two are at rest that are joined. */
  const rest = sizes.reduce((sum, size) => sum + size, 0) / nodes.length + GAP * 1.5;
  // From the middle outwards, near to what each is joined with. The same drawing always gives the same places
  const start: Places = [];
  for (const [i, node] of walkFrom([0], neighborsIn(graph)).order.entries()) {
    const radius = rest * 0.6 * Math.sqrt(i);
    start[node] = { x: radius * Math.cos(i * 2.4), y: radius * Math.sin(i * 2.4) };
  }
  const found = calculated('organic', [
    rest,
    nodes.length,
    edges.length,
    ...start.flatMap(({ x, y }) => [x, y]),
    ...edges.flat(),
  ]);
  const places =
    found === undefined
      ? settled(start, edges, rest)
      : nodes.map((_, i) => ({ x: found[2 * i] ?? 0, y: found[2 * i + 1] ?? 0 }));
  return apart(nodes, places, GAP / 2);
}

export const organic = (graph: Graph): Places => inParts(graph, atRest);

/**
 * A flow from the top down: everything stands below what leads to it, in rows, with few lines across each other. The
 * steps are those of Sugiyama: lines that lead back are turned around, each node gets a row, long lines get a place in
 * each row they go through, the rows are put in order, and then everything is moved to below what it is joined with.
 */
import { GAP, inParts, type Graph, type Places } from './graph';

const BETWEEN_ROWS = 60;
/** The room that a line takes that goes through a row. */
const LINE = 1;
const SWEEPS = 12;

type Edges = readonly (readonly [number, number])[];
const listsOf = (count: number, edges: Edges, from: 0 | 1): number[][] => {
  const lists: number[][] = Array.from({ length: count }, () => []);
  for (const edge of edges) lists[edge[from]]?.push(edge[1 - from] ?? 0);
  return lists;
};

/** The lines without those from a node to itself, and with those turned around that lead back to where they came by. */
function withoutCircles(count: number, edges: Edges): Edges {
  const next = listsOf(count, edges, 0);
  const isEnd = new Set(edges.flatMap(([from, to]) => (from === to ? [] : [to])));
  const state = new Uint8Array(count);
  const back = new Set<string>();
  const nodes = [...next.keys()];
  // From where nothing leads to, and then from whatever is left, which is on a circle
  for (const start of [...nodes.filter((node) => !isEnd.has(node)), ...nodes]) {
    if (state[start] !== 0) continue;
    const path: { node: number; at: number }[] = [{ node: start, at: 0 }];
    state[start] = 1;
    for (let top = path.at(-1); top !== undefined; top = path.at(-1)) {
      const to = next[top.node]?.[top.at];
      top.at += 1;
      if (to === undefined) {
        state[top.node] = 2;
        path.pop();
      } else if (state[to] === 1) back.add(`${String(top.node)} ${String(to)}`);
      else if (state[to] === 0) {
        state[to] = 1;
        path.push({ node: to, at: 0 });
      }
    }
  }
  return edges.flatMap(([from, to]): [number, number][] => {
    if (from === to) return [];
    return [back.has(`${String(from)} ${String(to)}`) ? [to, from] : [from, to]];
  });
}

/** The row of each: below all that leads to it, and no further up from what it leads to than it has to be. */
function rowsOf(count: number, edges: Edges): number[] {
  const next = listsOf(count, edges, 0);
  const waits = Array.from({ length: count }, () => 0);
  for (const [, to] of edges) waits[to] = (waits[to] ?? 0) + 1;
  const isStart = waits.map((wait) => wait === 0);
  const order = [...waits.keys()].filter((node) => isStart[node] === true);
  const rows = waits.map(() => 0);
  for (const node of order) {
    for (const to of next[node] ?? []) {
      rows[to] = Math.max(rows[to] ?? 0, (rows[node] ?? 0) + 1);
      waits[to] = (waits[to] ?? 0) - 1;
      if (waits[to] === 0) order.push(to);
    }
  }
  for (const node of order.toReversed()) {
    const below = (next[node] ?? []).map((to) => rows[to] ?? 0);
    if (isStart[node] === true && below.length > 0) rows[node] = Math.min(...below) - 1;
  }
  return rows;
}

/** How many pairs of lines between two rows go across each other. */
function crossings(upper: readonly number[], down: readonly number[][], at: Float64Array): number {
  const ends = upper.flatMap((node) =>
    (down[node] ?? []).map((to) => at[to] ?? 0).toSorted((a, b) => a - b),
  );
  const most = Math.max(0, ...ends) + 2;
  const tree = new Uint32Array(most + 1);
  let found = 0;
  for (const [seen, end] of ends.entries()) {
    let atMost = 0;
    for (let i = end + 1; i > 0; i -= i & -i) atMost += tree[i] ?? 0;
    found += seen - atMost;
    for (let i = end + 1; i <= most; i += i & -i) tree[i] = (tree[i] ?? 0) + 1;
  }
  return found;
}

/** Puts each row in the order of what its nodes are joined with above, then below, and so on; the best is kept. */
function ordered(rows: number[][], up: readonly number[][], down: readonly number[][]): number[][] {
  const at = new Float64Array(up.length);
  const number = (row: readonly number[]): void => {
    for (const [i, node] of row.entries()) at[node] = i;
  };
  for (const row of rows) number(row);
  const count = (): number => rows.reduce((sum, row) => sum + crossings(row, down, at), 0);
  let best = { rows: rows.map((row) => [...row]), count: count() };
  for (let sweep = 0; sweep < SWEEPS && best.count > 0; sweep += 1) {
    const isDown = sweep % 2 === 0;
    const joined = isDown ? up : down;
    for (const row of isDown ? rows : rows.toReversed()) {
      const wanted = new Map(
        row.map((node) => {
          const ends = joined[node] ?? [];
          const sum = ends.reduce((all, end) => all + (at[end] ?? 0), 0);
          return [node, ends.length === 0 ? (at[node] ?? 0) : sum / ends.length];
        }),
      );
      row.sort((a, b) => (wanted.get(a) ?? 0) - (wanted.get(b) ?? 0));
      number(row);
    }
    const now = count();
    if (now < best.count) best = { rows: rows.map((row) => [...row]), count: now };
  }
  return best.rows;
}

/**
 * The places nearest to those that are wanted where each stands at least so far behind the one before: those that want
 * to be in front of the ones before them go together to the middle of what they want.
 */
function settled(
  wanted: readonly { at: number; weight: number }[],
  offsets: readonly number[],
): number[] {
  const groups: { sum: number; weight: number; count: number }[] = [];
  for (const [i, { at, weight }] of wanted.entries()) {
    let group = { sum: (at - (offsets[i] ?? 0)) * weight, weight, count: 1 };
    for (let last = groups.at(-1); last !== undefined; last = groups.at(-1)) {
      if (last.sum / last.weight < group.sum / group.weight) break;
      groups.pop();
      group = {
        sum: last.sum + group.sum,
        weight: last.weight + group.weight,
        count: last.count + group.count,
      };
    }
    groups.push(group);
  }
  return groups
    .flatMap(({ sum, weight, count }) => Array.from({ length: count }, () => sum / weight))
    .map((place, i) => place + (offsets[i] ?? 0));
}

function layeredPart({ nodes, edges, between = BETWEEN_ROWS }: Graph): Places {
  const straight = withoutCircles(nodes.length, edges);
  const rowOf = rowsOf(nodes.length, straight);
  const first = Math.min(...rowOf);
  const rows: number[][] = [];
  const widths = nodes.map(({ width }) => width);
  const put = (node: number, row: number): void => {
    (rows[row - first] ??= []).push(node);
  };
  for (const [node, row] of rowOf.entries()) put(node, row);
  /** Each goes from one row to the next. */
  const steps: [number, number][] = [];
  for (const [from, to] of straight) {
    let last = from;
    for (let row = (rowOf[from] ?? 0) + 1; row < (rowOf[to] ?? 0); row += 1) {
      const node = widths.push(LINE) - 1;
      put(node, row);
      steps.push([last, node]);
      last = node;
    }
    steps.push([last, to]);
  }
  const [up, down] = [listsOf(widths.length, steps, 1), listsOf(widths.length, steps, 0)];
  const order = ordered(rows, up, down);

  const isLine = (node: number): boolean => node >= nodes.length;
  const offsets = order.map((row) => {
    let end = 0;
    return row.map((node, i) => {
      const [width, before] = [widths[node] ?? 0, row[i - 1]];
      if (before !== undefined)
        end += ((widths[before] ?? 0) + width) / 2 + (isLine(node) && isLine(before) ? 15 : GAP);
      return end;
    });
  });
  const x = new Float64Array(widths.length);
  for (const [r, row] of order.entries())
    for (const [i, node] of row.entries())
      x[node] = (offsets[r]?.[i] ?? 0) - (offsets[r]?.at(-1) ?? 0) / 2;
  // Down, up, and at last by both sides
  for (let sweep = 0; sweep < SWEEPS; sweep += 1) {
    const isDown = sweep % 2 === 0;
    const isLast = sweep >= SWEEPS - 4;
    for (const r of isDown ? order.keys() : [...order.keys()].toReversed()) {
      const row = order[r] ?? [];
      const wanted = row.map((node) => {
        const ends = [
          ...(isDown || isLast ? (up[node] ?? []) : []),
          ...(!isDown || isLast ? (down[node] ?? []) : []),
        ];
        let [sum, weight] = [0, 0];
        for (const end of ends) {
          // Long lines are to be straight before all
          const pull = isLine(node) && isLine(end) ? 8 : isLine(node) || isLine(end) ? 2 : 1;
          sum += (x[end] ?? 0) * pull;
          weight += pull;
        }
        return weight === 0 ? { at: x[node] ?? 0, weight: 0.01 } : { at: sum / weight, weight };
      });
      for (const [i, place] of settled(wanted, offsets[r] ?? []).entries()) x[row[i] ?? 0] = place;
    }
  }

  const places: Places = [];
  let top = 0;
  for (const row of order) {
    const high = Math.max(0, ...row.map((node) => nodes[node]?.height ?? 0));
    for (const node of row)
      if (!isLine(node)) places[node] = { x: x[node] ?? 0, y: top + high / 2 };
    top += high + between;
  }
  return places;
}

export const flowDown = (graph: Graph): Places => inParts(graph, layeredPart);
/** The same, from the left to the right. */
export const flowRight = (graph: Graph): Places =>
  flowDown({
    ...graph,
    nodes: graph.nodes.map(({ width, height }) => ({ width: height, height: width })),
  }).map(({ x, y }) => ({ x: y, y: x }));

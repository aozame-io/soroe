/** Edits that find places for many things at once, by what joins them. */
import { add, boxAround, middle, minus, turned, type Box, type Point } from '../canvas/geometry';
import { apart } from '../layout/apart';
import type { Graph, Places } from '../layout/graph';
import { flowDown, flowRight } from '../layout/layered';
import { organic } from '../layout/organic';
import { circle, radial } from '../layout/round';
import type { End, Line, Page, Thing } from '../model';
import { around, familyOf, type Family } from '../shapes/place';
import { ROW } from '../shapes/tables';
import { movedLine, patched, turnAround } from './edits';

export const LAYOUTS = ['down', 'right', 'radial', 'circle', 'organic', 'apart'] as const;
export type LayoutName = (typeof LAYOUTS)[number];

const ORDERS: Readonly<Record<Exclude<LayoutName, 'apart'>, (graph: Graph) => Places>> = {
  down: flowDown,
  right: flowRight,
  radial,
  circle,
  organic,
};
/** Between things that lay on each other. */
const APART = 10;

/** Which of the nodes an end is at: itself, or something that lies in it. */
function nodeAt(family: Family, nodes: ReadonlyMap<string, number>, { thing }: End) {
  const at = thing === undefined ? undefined : family.byId.get(thing);
  if (at === undefined) return undefined;
  for (const one of [at, ...around(family, at)]) {
    const node = nodes.get(one.id);
    if (node !== undefined) return node;
  }
  return undefined;
}

/** Those that find their own place: a lifeline stands where its messages need it. */
export const canBeLaidOut = (thing: Thing | undefined): boolean =>
  thing?.kind === 'shape' &&
  !thing.locked &&
  thing.placed === undefined &&
  thing.shape !== 'umlLifeline' &&
  thing.shape !== ROW;

/** The corner of all together. */
const cornerOf = (boxes: readonly Box[]): Point => {
  const all = boxAround(boxes);
  return { x: all?.x ?? 0, y: all?.y ?? 0 };
};

/** The page with the boxes in new places. The corner of all together stays where it is. */
export function laidOut(page: Page, boxes: ReadonlyMap<string, Box>, name: LayoutName): Page {
  if (boxes.size < 2) return page;
  const family = familyOf(page.things);
  const nodes = [...boxes.values()];
  const numbers = new Map([...boxes.keys()].map((id, i) => [id, i]));
  /** The lines between two of them, and those that lie within one. */
  const joins = new Map<string, readonly [number, number]>();
  for (const thing of page.things) {
    if (thing.kind !== 'line') continue;
    const [from, to] = [thing.from, thing.to].map((end) => nodeAt(family, numbers, end));
    if (from !== undefined && to !== undefined) joins.set(thing.id, [from, to]);
  }
  const places =
    name === 'apart'
      ? apart(nodes, nodes.map(middle), APART)
      : ORDERS[name]({ nodes, edges: [...joins.values()] });
  const corners = places.map(({ x, y }, i): Box => {
    const { width, height } = nodes[i] ?? { width: 0, height: 0 };
    return { x: x - width / 2, y: y - height / 2, width, height };
  });
  // Things that only go apart stay around the middle where they are
  const by = name === 'apart' ? { x: 0, y: 0 } : minus(cornerOf(nodes), cornerOf(corners));
  const moves = corners.map((box, i) => {
    const from = nodes[i] ?? box;
    // On whole pixels, as if they had been put there by hand; what did not move stays as it is
    if (Math.abs(box.x + by.x - from.x) < 0.01 && Math.abs(box.y + by.y - from.y) < 0.01)
      return { x: 0, y: 0 };
    return { x: Math.round(box.x + by.x) - from.x, y: Math.round(box.y + by.y) - from.y };
  });
  const change = (thing: Thing): Thing => {
    if (thing.kind === 'line') return lineAfter(thing, joins.get(thing.id), moves, name);
    const own = moves[numbers.get(thing.id) ?? -1];
    if (own === undefined || thing.kind !== 'shape' || (own.x === 0 && own.y === 0)) return thing;
    const within = turned(own, { x: 0, y: 0 }, -turnAround(page, thing));
    return { ...thing, box: { ...thing.box, ...add(thing.box, within) } };
  };
  // A line that lies in one of them goes along by itself
  const isInside = (thing: Thing): boolean =>
    around(family, thing).some((outer) => numbers.has(outer.id));
  const ids = page.things.flatMap((thing) => (isInside(thing) ? [] : [thing.id]));
  return patched(page, ids, change);
}

/** A line between two that moved finds its way anew; one that begins and ends at the same goes along with it. */
function lineAfter(
  line: Line,
  join: readonly [number, number] | undefined,
  moves: readonly Point[],
  name: LayoutName,
): Line {
  if (join === undefined) return line;
  const [from, to] = join;
  const [by, other] = [moves[from], moves[to]];
  if (by === undefined || other === undefined) return line;
  if (by.x === other.x && by.y === other.y) return movedLine(line, by);
  if (name === 'apart') return line;
  const isFree = line.via.length === 0 && line.from.at === undefined && line.to.at === undefined;
  return isFree
    ? line
    : {
        ...line,
        via: [],
        from: { ...line.from, at: undefined },
        to: { ...line.to, at: undefined },
      };
}

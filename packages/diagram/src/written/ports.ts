/** Where each line leaves one thing and comes to the other: along the flow, and with some room between two of them. */
import { add, type Box, type Point } from '../canvas/geometry';
import type { Direction, Sketch, SketchEdge } from './sketch';

type Side = 'top' | 'right' | 'bottom' | 'left';
type Ports = { readonly from: Point | undefined; readonly to: Point | undefined };
type Stop = { readonly edge: SketchEdge; readonly end: 'from' | 'to'; readonly other: number };

/** For each way of the flow: the side that lines leave by, the one they come to, and the one for those that go back. */
const SIDES: Readonly<Record<Direction, readonly [out: Side, into: Side, back: Side]>> = {
  down: ['bottom', 'top', 'right'],
  up: ['top', 'bottom', 'right'],
  right: ['right', 'left', 'bottom'],
  left: ['left', 'right', 'bottom'],
};
const spot = (side: Side, part: number): Point => {
  if (side === 'top' || side === 'bottom') return { x: part, y: side === 'top' ? 0 : 1 };
  return { x: side === 'left' ? 0 : 1, y: part };
};
const isUpright = (side: Side): boolean => side === 'left' || side === 'right';

/** `boxes` are the places of all in what they lie in. */
export function portsOf(sketch: Sketch, boxes: ReadonlyMap<string, Box>): Map<SketchEdge, Ports> {
  const homes = new Map([...sketch.nodes, ...sketch.groups].map(({ id, group }) => [id, group]));
  const turns = new Map(sketch.groups.map(({ id, direction }) => [id, direction]));
  const holders = (id: string): string[] => {
    const found: string[] = [];
    for (let one = homes.get(id); one !== undefined; one = homes.get(one)) found.push(one);
    return found;
  };
  const onSheet = (id: string): Box => {
    const own = boxes.get(id) ?? { x: 0, y: 0, width: 0, height: 0 };
    const corner = holders(id).reduce<Point>(
      (at, one) => add(at, boxes.get(one) ?? { x: 0, y: 0 }),
      own,
    );
    return { ...own, x: corner.x, y: corner.y };
  };
  /** The way things flow in the group that both ends lie in. */
  const flowOf = ({ from, to }: SketchEdge): Direction => {
    const outer = holders(to);
    const both = holders(from).slice(holders(from).findIndex((one) => outer.includes(one)));
    const shared = holders(from).some((one) => outer.includes(one)) ? both : [];
    return shared.map((one) => turns.get(one)).find((one) => one !== undefined) ?? sketch.direction;
  };

  const stops = new Map<string, { side: Side; list: Stop[] }>();
  const stopAt = (id: string, side: Side, stop: Stop): void => {
    const key = `${side} ${id}`;
    const known = stops.get(key);
    if (known === undefined) stops.set(key, { side, list: [stop] });
    else known.list.push(stop);
  };
  for (const edge of sketch.edges) {
    // One in the other has no way that all can see, nor has a line to itself
    if (edge.from === edge.to || holders(edge.from).includes(edge.to)) continue;
    if (holders(edge.to).includes(edge.from)) continue;
    const [a, b] = [onSheet(edge.from), onSheet(edge.to)];
    const flow = flowOf(edge);
    const [out, into, back] = SIDES[flow];
    const [first, last] = flow === 'up' || flow === 'left' ? [b, a] : [a, b];
    const isLyingDown = isUpright(out);
    const gap = isLyingDown ? last.x - first.x - first.width : last.y - first.y - first.height;
    const over = isLyingDown ? first.x - last.x - last.width : first.y - last.y - last.height;
    if (gap < 0 && over < 0) continue;
    const [outOf, comesTo] = gap >= 0 ? [out, into] : [back, back];
    const across = (box: Box, side: Side): number =>
      isUpright(side) ? box.y + box.height / 2 : box.x + box.width / 2;
    stopAt(edge.from, outOf, { edge, end: 'from', other: across(b, outOf) });
    stopAt(edge.to, comesTo, { edge, end: 'to', other: across(a, comesTo) });
  }

  const ports = new Map<SketchEdge, Ports>();
  for (const { side, list } of stops.values()) {
    for (const [i, { edge, end }] of list.toSorted((x, y) => x.other - y.other).entries()) {
      const known = ports.get(edge) ?? { from: undefined, to: undefined };
      ports.set(edge, { ...known, [end]: spot(side, (i + 1) / (list.length + 1)) });
    }
  }
  return ports;
}

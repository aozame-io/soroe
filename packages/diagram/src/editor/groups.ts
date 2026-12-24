/** Several things made one that moves as a whole, and taken apart again. Nothing moves on the sheet by either. */
import {
  add,
  boxAround,
  middle,
  minus,
  turned,
  turnedCorners,
  wholeTurn,
  type Point,
} from '../canvas/geometry';
import { newShape } from '../file/fresh';
import type { End, Line, Page, Shape, Thing } from '../model';
import { around, familyOf, placeOf, withInner, type Family } from '../shapes/place';
import { topmost } from './copies';

const ZERO: Point = { x: 0, y: 0 };
const shiftedEnd = (end: End, by: Point): End =>
  end.point === undefined ? end : { ...end, point: add(end.point, by) };
const shiftedLine = (line: Line, by: Point): Line => ({
  ...line,
  from: shiftedEnd(line.from, by),
  to: shiftedEnd(line.to, by),
  via: line.via.map((point) => add(point, by)),
});

/** The corner on the sheet from which the points of a line are counted. */
function originOf(family: Family, thing: Thing): Point {
  const outer = around(family, thing).find((one): one is Shape => one.kind === 'shape');
  return outer === undefined ? ZERO : placeOf(family, outer).box;
}
/** A thing as it stands on the sheet, for one that leaves what it lies in. */
export function onSheet(family: Family, thing: Thing): Thing {
  if (thing.kind === 'line') return shiftedLine(thing, originOf(family, thing));
  if (thing.kind === 'layer') return thing;
  const { box, rotation } = placeOf(family, thing);
  return { ...thing, box, rotation, placed: undefined };
}
function pointsOf(thing: Thing): readonly Point[] {
  if (thing.kind === 'shape') return turnedCorners(thing.box, thing.rotation);
  if (thing.kind === 'layer') return [];
  return [...thing.via, ...[thing.from, thing.to].flatMap((end) => end.point ?? [])];
}

type Outcome = { page: Page; ids: string[] };

/** Puts things in a group, in `layer` when they come from several places, in front of the one of them that was in front. Fewer than two make none. */
export function grouped(page: Page, ids: readonly string[], layer: string): Outcome | undefined {
  const family = familyOf(page.things);
  const top = new Set(topmost(page, ids));
  const mine = page.things.filter(
    (thing) =>
      top.has(thing.id) &&
      thing.kind !== 'layer' &&
      // A text on a line stays on its line
      around(family, thing).every((outer) => outer.kind !== 'line'),
  );
  if (mine.length < 2) return undefined;
  const parents = new Set(mine.map((thing) => thing.parent));
  const [parent] = parents;
  const stays =
    parents.size === 1 &&
    parent !== undefined &&
    mine.every((thing) => thing.kind !== 'shape' || thing.placed === undefined);
  const loose = stays ? mine : mine.map((thing) => onSheet(family, thing));
  const box = boxAround(loose.flatMap(pointsOf));
  if (box === undefined) return undefined;
  const group = newShape('group', stays ? parent : layer, box);
  const by = minus(ZERO, box);
  const inside = new Map(
    loose.map((thing): [string, Thing] => {
      const put = { parent: group.id };
      if (thing.kind === 'line') return [thing.id, { ...shiftedLine(thing, by), ...put }];
      if (thing.kind === 'layer') return [thing.id, thing];
      return [thing.id, { ...thing, ...put, box: { ...thing.box, ...add(thing.box, by) } }];
    }),
  );
  const going = withInner(family, inside.keys());
  const last = page.things.findLastIndex((thing) => inside.has(thing.id));
  const rest = (from: number, to?: number): Thing[] =>
    page.things.slice(from, to).filter((thing) => !going.has(thing.id));
  const members = page.things
    .filter((thing) => going.has(thing.id))
    .map((thing) => inside.get(thing.id) ?? thing);
  return {
    page: { ...page, things: [...rest(0, last), group, ...members, ...rest(last)] },
    ids: [group.id],
  };
}

/** What lay in the group, in what the group lay in. */
function freed(group: Shape, thing: Thing): Thing {
  const put = { parent: group.parent };
  if (thing.kind === 'line') return { ...shiftedLine(thing, group.box), ...put };
  if (thing.kind === 'layer') return thing;
  const { width, height } = group.box;
  const part = thing.placed ?? ZERO;
  const box = {
    ...thing.box,
    ...add(thing.box, { x: part.x * width, y: part.y * height }),
  };
  const spot = turned(middle(box), { x: width / 2, y: height / 2 }, group.rotation);
  return {
    ...thing,
    ...put,
    placed: undefined,
    rotation: wholeTurn(thing.rotation + group.rotation),
    box: {
      ...box,
      x: group.box.x + spot.x - box.width / 2,
      y: group.box.y + spot.y - box.height / 2,
    },
  };
}

function apart(page: Page, group: Shape): Outcome {
  const family = familyOf(page.things);
  const center = middle(placeOf(family, group).box);
  const inside = (family.within.get(group.id) ?? []).map((thing) => freed(group, thing));
  const known = new Set(inside.map((thing) => thing.id));
  /** A line to the group itself ends where the middle of that was. */
  const loosened = (thing: Thing): Thing => {
    if (thing.kind !== 'line') return thing;
    const free = (end: End): End =>
      end.thing === group.id
        ? { thing: undefined, at: undefined, point: minus(center, originOf(family, thing)) }
        : end;
    const [from, to] = [free(thing.from), free(thing.to)];
    return from === thing.from && to === thing.to ? thing : { ...thing, from, to };
  };
  const things = page.things.flatMap((thing) => {
    if (thing.id === group.id) return inside;
    return known.has(thing.id) ? [] : [loosened(thing)];
  });
  return { page: { ...page, things }, ids: [...known] };
}

export const isGroup = (thing: Thing | undefined): thing is Shape =>
  thing?.kind === 'shape' && thing.shape === 'group' && thing.placed === undefined;

/** Takes the groups among the things apart, one level of each. */
export function ungrouped(page: Page, ids: readonly string[]): Outcome | undefined {
  let next = page;
  const chosen: string[] = [];
  for (const id of ids) {
    const thing = familyOf(next.things).byId.get(id);
    if (isGroup(thing)) {
      const found = apart(next, thing);
      next = found.page;
      chosen.push(...found.ids);
    } else chosen.push(id);
  }
  return next === page ? undefined : { page: next, ids: chosen };
}

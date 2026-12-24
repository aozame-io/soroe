/** A page as it is drawn: where everything is, the ways of the lines, and the marks. */
import { add, boxAround, sameBox, type Box, type Point } from '../canvas/geometry';
import type { Mark } from '../canvas/marks';
import { routeOf, besideLine } from '../lines/route';
import { shiftOf, wayShift } from '../lines/shift';
import type { End, Line, Page, Shape, Thing } from '../model';
import {
  cornersOn,
  familyOf,
  isOnLine,
  isShown,
  seenAs,
  placeOf,
  around,
  type Family,
  type Placed,
} from '../shapes/place';
import { lineMark, movedMark, shapeMark, type DrawOptions } from './thingMarks';

export type Laid = {
  readonly line: Line;
  readonly points: readonly Point[];
  /** What the way was made from: while these are the same, so is the way. */
  readonly from: Placed | undefined;
  readonly to: Placed | undefined;
  readonly origin: Point;
};
export type Scene = {
  readonly page: Page;
  readonly family: Family;
  /** What is seen, from the back to the front. */
  readonly order: readonly Thing[];
  readonly placed: ReadonlyMap<string, Placed>;
  readonly lines: ReadonlyMap<string, Laid>;
  /** What a thing looks like. Made when it is asked for first: of a large page, most is out of sight. */
  readonly markOf: (id: string) => Mark | undefined;
  /** All of them, from the back to the front. */
  readonly marks: readonly Mark[];
};

/** The marks made so far. A place or a way comes into another scene only with the same `DrawOptions`. */
const marked = new WeakMap<Placed | Laid, Mark>();

const ZERO: Point = { x: 0, y: 0 };

/** A line within a container that is folded, though it may itself lie outside of it. */
function isFoldedIn(family: Family, { from, to }: Line): boolean {
  if (from.thing === undefined || to.thing === undefined) return false;
  const [a, b] = [seenAs(family, from.thing), seenAs(family, to.thing)];
  return a === b && (a !== from.thing || b !== to.thing);
}
/** Things in the order they are painted: what lies in a thing comes right after it. */
function painted(family: Family): Thing[] {
  const out: Thing[] = [];
  const seen = new Set<string>();
  const left = [...(family.within.get(undefined) ?? [])].toReversed();
  for (let thing = left.pop(); thing !== undefined; thing = left.pop()) {
    if (seen.has(thing.id)) continue;
    seen.add(thing.id);
    if (thing.hidden || (thing.kind === 'line' && isFoldedIn(family, thing))) continue;
    out.push(thing);
    if (thing.kind === 'shape' && thing.collapsed) continue;
    left.push(...(family.within.get(thing.id) ?? []).toReversed());
  }
  return out;
}

const shiftedEnd = (end: End, by: Point): End =>
  end.point === undefined ? end : { ...end, point: add(end.point, by) };
/** The points of a line are counted from the corner of what it lies in. */
const onSheet = (line: Line, origin: Point): Line =>
  origin.x === 0 && origin.y === 0
    ? line
    : {
        ...line,
        from: shiftedEnd(line.from, origin),
        to: shiftedEnd(line.to, origin),
        via: line.via.map((point) => add(point, origin)),
      };

/**
 * The scene with its marks. Made apart from `sceneOf`: a function made in there would hold the scene before, that one the
 * one before it, and so every step of a drag for good.
 */
function withMarks(laid: Omit<Scene, 'markOf' | 'marks'>, options: DrawOptions): Scene {
  const { order, placed, lines } = laid;
  const markOf = (id: string): Mark | undefined => {
    const now = placed.get(id) ?? lines.get(id);
    if (now === undefined) return undefined;
    const known = marked.get(now);
    if (known !== undefined) return known;
    const made = 'line' in now ? lineMark(now.line, now.points, options) : shapeMark(now, options);
    marked.set(now, made);
    return made;
  };
  let all: readonly Mark[] | undefined;
  return {
    ...laid,
    markOf,
    get marks() {
      all ??= order.flatMap(({ id }) => markOf(id) ?? []);
      return all;
    },
  };
}

/** Lays the page out, ready to be drawn. What did not change since `before` is taken from there. */
export function sceneOf(page: Page, options: DrawOptions, before?: Scene): Scene {
  const family = familyOf(page.things);
  const order = painted(family);
  const placed = new Map<string, Placed>();
  const lines = new Map<string, Laid>();
  const place = (shape: Shape): Placed => {
    const now = placeOf(family, shape, (id, spot) => besideLine(lines.get(id)?.points ?? [], spot));
    const was = before?.placed.get(shape.id);
    const isSame =
      was?.shape === shape && was.rotation === now.rotation && sameBox(was.box, now.box);
    const kept = isSame ? was : now;
    placed.set(shape.id, kept);
    return kept;
  };
  const late: Shape[] = [];
  for (const thing of family.byId.values()) {
    if (thing.kind !== 'shape' || !isShown(family, thing)) continue;
    if (isOnLine(family, thing)) late.push(thing);
    else place(thing);
  }

  /** An end at something in a folded container is at that container. */
  const asSeen = (end: End): End => {
    if (end.thing === undefined) return end;
    const id = seenAs(family, end.thing);
    return id === end.thing ? end : { ...end, thing: id, at: undefined };
  };
  const lay = (line: Line): void => {
    const outer = around(family, line).find((one) => one.kind === 'shape');
    const box = outer === undefined ? undefined : placed.get(outer.id)?.box;
    const origin: Point = box === undefined ? ZERO : { x: box.x, y: box.y };
    const [from, to] = [line.from, line.to].map((end) => {
      const { thing } = asSeen(end);
      return thing === undefined ? undefined : placed.get(thing);
    });
    const was = before?.lines.get(line.id);
    if (
      was?.line === line &&
      was.from === from &&
      was.to === to &&
      was.origin.x === origin.x &&
      was.origin.y === origin.y &&
      !endsOnLine(line)
    ) {
      lines.set(line.id, was);
      return;
    }
    const by = was?.line === line ? wayShift(line, was, { from, to }) : undefined;
    if (was !== undefined && by !== undefined) {
      const points = was.points.map((point) => add(point, by));
      lines.set(line.id, { line, points, from, to, origin });
      return;
    }
    const drawn = onSheet(line, origin);
    /** An end at another line is at the middle of that. */
    const settledEnd = (end: End): End => {
      const other = end.thing === undefined ? undefined : lines.get(end.thing);
      return other === undefined
        ? end
        : { thing: undefined, at: undefined, point: besideLine(other.points, ZERO) };
    };
    const points = routeOf(
      { ...drawn, from: settledEnd(asSeen(drawn.from)), to: settledEnd(asSeen(drawn.to)) },
      (id) => placed.get(id),
    );
    lines.set(line.id, { line, points, from, to, origin });
  };
  const endsOnLine = (line: Line): boolean =>
    [line.from.thing, line.to.thing].some(
      (id) => id !== undefined && family.byId.get(id)?.kind === 'line',
    );
  const all = order.filter((thing): thing is Line => thing.kind === 'line');
  for (const line of all) if (!endsOnLine(line)) lay(line);
  for (const line of all) if (endsOnLine(line)) lay(line);
  const isLaid = (thing: Thing): boolean => thing.kind !== 'line' || lines.has(thing.id);
  for (const shape of late) if (around(family, shape).every(isLaid)) place(shape);

  for (const [id, now] of placed) {
    const was = before?.placed.get(id);
    const old = was === undefined || was === now ? undefined : marked.get(was);
    if (old !== undefined && shiftOf(was, now) !== undefined) marked.set(now, movedMark(old, now));
  }
  return withMarks({ page, family, order, placed, lines }, options);
}

/** The box around a thing as it is seen on the sheet. */
export function boundsOf(scene: Scene, id: string): Box | undefined {
  const placed = scene.placed.get(id);
  if (placed !== undefined) return boxAround(cornersOn(placed));
  return boxAround(scene.lines.get(id)?.points ?? []);
}
export function boundsOfAll(scene: Scene, ids?: readonly string[]): Box | undefined {
  const boxes = (ids ?? scene.order.map((thing) => thing.id)).flatMap(
    (id) => boundsOf(scene, id) ?? [],
  );
  return boxAround(boxes.flatMap((box) => [box, { x: box.x + box.width, y: box.y + box.height }]));
}

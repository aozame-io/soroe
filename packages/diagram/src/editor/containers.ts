/** Shapes that hold others: what lies in them moves along with them, and is not seen while they are folded. */
import { add, middle, minus, turned, wholeTurn, type Point } from '../canvas/geometry';
import type { Scene } from '../draw/scene';
import type { Line, Page, Shape, Thing } from '../model';
import { foldedSize } from '../shapes/lanes';
import {
  around,
  familyOf,
  isLocked,
  isOn,
  isOnLine,
  placeOf,
  withInner,
  type Family,
  type Placed,
} from '../shapes/place';
import { topmost } from './copies';
import type { Editor } from './editor';
import { patched } from './edits';
import { onSheet, shiftedLine } from './groups';

const isContainer = (thing: Thing | undefined): thing is Shape =>
  thing?.kind === 'shape' && thing.container;

/** The front container at a point of the sheet that something can be put into. */
export function containerAt(
  scene: Scene,
  point: Point,
  without?: ReadonlySet<string>,
): Placed | undefined {
  for (const { id } of scene.order.toReversed()) {
    const placed = scene.placed.get(id);
    if (placed === undefined || !placed.shape.container || placed.shape.collapsed) continue;
    if (without?.has(id) === true || isLocked(scene.family, placed.shape)) continue;
    if (isOn(placed, point)) return placed;
  }
  return undefined;
}

/** A shape that stands on the sheet, as it stands in a container there. */
export function standingIn({ box, rotation }: Placed, shape: Shape): Shape {
  if (rotation === 0) return { ...shape, box: { ...shape.box, ...minus(shape.box, box) } };
  const { width, height } = shape.box;
  const spot = turned(middle(shape.box), middle(box), -rotation);
  const corner = minus({ x: spot.x - width / 2, y: spot.y - height / 2 }, box);
  return {
    ...shape,
    box: { ...corner, width, height },
    rotation: wholeTurn(shape.rotation - rotation),
  };
}

const layerOver = (family: Family, thing: Thing): Thing | undefined =>
  around(family, thing).find((outer) => outer.kind === 'layer');
/** What shapes can be taken out of, and put into. */
const isHome = (thing: Thing | undefined): boolean => thing?.kind === 'layer' || isContainer(thing);

/** A line between two things of one container lies in that container too, so that it is folded and moved with it. */
function settledLine(family: Family, line: Line): Line {
  const [from, to] = [line.from.thing, line.to.thing].map((id) =>
    id === undefined ? undefined : family.byId.get(id),
  );
  if (from === undefined || to === undefined || !isHome(family.byId.get(line.parent ?? '')))
    return line;
  const others = new Set(around(family, to));
  const home =
    around(family, from).find((outer) => isHome(outer) && others.has(outer)) ??
    layerOver(family, from);
  if (home === undefined || home.id === line.parent) return line;
  const loose = onSheet(family, line);
  if (loose.kind !== 'line') return line;
  const corner = home.kind === 'shape' ? placeOf(family, home).box : { x: 0, y: 0 };
  return { ...shiftedLine(loose, { x: -corner.x, y: -corner.y }), parent: home.id };
}

const inFront = (page: Page, changed: ReadonlyMap<string, Thing>): Page => ({
  ...page,
  things: [...page.things.filter((thing) => !changed.has(thing.id)), ...changed.values()],
});

/**
 * Puts shapes into a container, or with none out of theirs onto its layer. They stay where they are on the sheet. What
 * is in a group stays in it, and a text on a line on its line. `ids` are none that lie in each other.
 */
export function rehomed(page: Page, ids: readonly string[], home: string | undefined): Page {
  const family = familyOf(page.things);
  const to = home === undefined ? undefined : family.byId.get(home);
  const own = to === undefined ? new Set<string>() : withInner(family, ids);
  const going = new Map<string, Thing>();
  for (const id of ids) {
    const thing = family.byId.get(id);
    if (thing?.kind !== 'shape' || thing.placed !== undefined) continue;
    const from = family.byId.get(thing.parent ?? '');
    const target = to ?? (isContainer(from) ? layerOver(family, from) : undefined);
    if (target === undefined || target === from || own.has(target.id) || !isHome(from)) continue;
    const loose = onSheet(family, thing);
    if (loose.kind !== 'shape') continue;
    const put = target.kind === 'shape' ? standingIn(placeOf(family, target), loose) : loose;
    going.set(id, { ...put, parent: target.id });
  }
  if (going.size === 0) return page;
  const next = inFront(page, going);
  const after = familyOf(next.things);
  const moved = withInner(after, going.keys());
  const lines = new Map(
    next.things.flatMap((thing): [string, Line][] => {
      if (thing.kind !== 'line' || moved.has(thing.id)) return [];
      if (![thing.from.thing, thing.to.thing].some((id) => id !== undefined && moved.has(id)))
        return [];
      const line = settledLine(after, thing);
      return line === thing ? [] : [[thing.id, line]];
    }),
  );
  return lines.size === 0 ? next : inFront(next, lines);
}

/** Folds containers to their title, or opens them to the size they had. Their upper left corner stays. */
export const folded = (page: Page, ids: readonly string[], collapsed: boolean): Page =>
  patched(page, ids, (thing) => {
    if (!isContainer(thing) || thing.collapsed === collapsed) return thing;
    const { box, rotation } = thing;
    const { width, height } = thing.otherSize ?? (collapsed ? foldedSize(thing) : box);
    const corner = turned(box, middle(box), rotation);
    const center = add(corner, turned({ x: width / 2, y: height / 2 }, { x: 0, y: 0 }, rotation));
    return {
      ...thing,
      collapsed,
      box: { x: center.x - width / 2, y: center.y - height / 2, width, height },
      otherSize: { width: box.width, height: box.height },
    };
  });

export function containing(editor: Editor) {
  const chosen = (): Shape[] => editor.chosen().filter(isContainer);
  return {
    /** Folds or opens the containers, or the chosen ones. */
    fold(collapsed: boolean, ids: readonly string[] = chosen().map(({ id }) => id)): void {
      if (ids.length === 0) return;
      editor.edit((page) => folded(page, ids, collapsed), { select: ids });
    },
    /** The containers that the chosen shapes can be put into, and the one they are in. */
    homes(): { all: Shape[]; now: string | undefined } {
      const { family } = editor.scene();
      const ids = topmost(editor.page(), editor.selection());
      const own = withInner(family, ids);
      const things = ids.flatMap((id) => family.byId.get(id) ?? []);
      const first = things.find(
        (thing) =>
          thing.kind === 'shape' &&
          thing.placed === undefined &&
          !isOnLine(family, thing) &&
          isHome(family.byId.get(thing.parent ?? '')),
      );
      const all = [...family.byId.values()].filter(
        (thing): thing is Shape =>
          isContainer(thing) && !own.has(thing.id) && !isLocked(family, thing),
      );
      if (first === undefined) return { all: [], now: undefined };
      const parent = family.byId.get(first.parent ?? '');
      return { all, now: isContainer(parent) ? parent.id : undefined };
    },
    putInto(home: string | undefined): void {
      editor.edit((page) => rehomed(page, topmost(page, editor.selection()), home));
    },
  };
}

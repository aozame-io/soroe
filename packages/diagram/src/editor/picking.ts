/** Which thing a pointer means. */
import type { Point } from '../canvas/geometry';
import { picked, type Selection } from '../canvas/selection';
import type { Scene } from '../draw/scene';
import { around, isHit, isLocked, isOn, type Placed } from '../shapes/place';
import { spotOf } from '../shapes/tables';
import { cellsIn, partOf } from './tableEdits';
import { wholePart } from './tableMerge';

/** The id that the drawn element under the pointer belongs to. */
export function thingAt(target: EventTarget | null): string | undefined {
  return target instanceof Element
    ? target.closest<SVGElement>('[data-thing]')?.dataset['thing']
    : undefined;
}

/**
 * What a press on a thing chooses. In a group that is the group, until something in the group is chosen:
 * then it is the thing itself, and so it is with the cells of a table. What is locked cannot be chosen.
 */
export function meant(scene: Scene, id: string, selection: Selection): string | undefined {
  const { family } = scene;
  const thing = family.byId.get(id);
  if (thing === undefined || isLocked(family, thing)) return undefined;
  // A shape that lies in a cell is a thing of its own, but a cell belongs to its table
  const table = spotOf(family, thing)?.grid.table;
  const groups = around(family, thing).filter(
    (outer) => outer === table || (outer.kind === 'shape' && outer.shape === 'group'),
  );
  let found = id;
  for (const group of groups) {
    const isInside =
      selection.includes(group.id) ||
      selection.some((one) => {
        const chosen = family.byId.get(one);
        return chosen !== undefined && around(family, chosen).includes(group);
      });
    if (isInside) break;
    found = group.id;
  }
  return found;
}

/** What is chosen after a press. With Shift that adds to the others, and in a table all cells in between. */
export function chosenBy(
  scene: Scene,
  before: Selection,
  id: string,
  { adds }: { adds: boolean },
): Selection {
  const isCell = (one: string): boolean =>
    spotOf(scene.family, scene.family.byId.get(one)) !== undefined;
  const part =
    adds && !before.includes(id) && isCell(id) && before.every(isCell)
      ? partOf(scene.page, [...before, id])
      : undefined;
  return part === undefined || before.length === 0
    ? picked(before, id, adds)
    : cellsIn(wholePart(part));
}

/** The front shape at a point of the sheet that a line can end at. */
export function shapeAt(scene: Scene, point: Point, without?: string): Placed | undefined {
  for (const { id } of scene.order.toReversed()) {
    const placed = scene.placed.get(id);
    if (placed === undefined || id === without || placed.shape.shape === 'group') continue;
    // A text on a line belongs to the line
    const spot = spotOf(scene.family, placed.shape);
    if (spot?.column !== undefined && isOn(placed, point))
      // A line ends at the row: that has its places on both sides of the table
      return scene.placed.get(spot.grid.rows[spot.row]?.id ?? '');
    const isLabel = around(scene.family, placed.shape).some((outer) => outer.kind === 'line');
    if (!isLabel && isHit(placed, point)) return placed;
  }
  return undefined;
}

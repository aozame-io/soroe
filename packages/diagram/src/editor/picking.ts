/** Which thing a pointer means. */
import type { Point } from '../canvas/geometry';
import type { Selection } from '../canvas/selection';
import type { Scene } from '../draw/scene';
import { around, isHit, isLocked, type Placed } from '../shapes/place';

/** The id that the drawn element under the pointer belongs to. */
export function thingAt(target: EventTarget | null): string | undefined {
  return target instanceof Element
    ? target.closest<SVGElement>('[data-thing]')?.dataset['thing']
    : undefined;
}

/**
 * What a press on a thing chooses. In a group that is the group, until something in the group is chosen:
 * then it is the thing itself. What is locked cannot be chosen.
 */
export function meant(scene: Scene, id: string, selection: Selection): string | undefined {
  const { family } = scene;
  const thing = family.byId.get(id);
  if (thing === undefined || isLocked(family, thing)) return undefined;
  const groups = around(family, thing).filter(
    (outer) => outer.kind === 'shape' && outer.shape === 'group',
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

/** The front shape at a point of the sheet that a line can end at. */
export function shapeAt(scene: Scene, point: Point, without?: string): Placed | undefined {
  for (const { id } of scene.order.toReversed()) {
    const placed = scene.placed.get(id);
    if (placed === undefined || id === without || placed.shape.shape === 'group') continue;
    // A text on a line belongs to the line
    const isLabel = around(scene.family, placed.shape).some((outer) => outer.kind === 'line');
    if (!isLabel && isHit(placed, point)) return placed;
  }
  return undefined;
}

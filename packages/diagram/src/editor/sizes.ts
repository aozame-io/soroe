/** Edits that give shapes another size or another turn. */
import { middle, minus, turned, wholeTurn, type Box, type Point } from '../canvas/geometry';
import { sceneOf, type Scene } from '../draw/scene';
import { guessed } from '../draw/text';
import type { End, Page, Shape, Thing } from '../model';
import { familyOf, isOnLine, placeOf, type Placed } from '../shapes/place';
import { patched, turnAround } from './edits';

const ZERO: Point = { x: 0, y: 0 };

const scaledEnd = (end: End, by: Point): End =>
  end.point === undefined
    ? end
    : { ...end, point: { x: end.point.x * by.x, y: end.point.y * by.y } };

/** What lies in a group grows with it. */
function scaled(thing: Thing, by: Point): Thing {
  if (thing.kind === 'layer') return thing;
  if (thing.kind === 'line')
    return {
      ...thing,
      from: scaledEnd(thing.from, by),
      to: scaledEnd(thing.to, by),
      via: thing.via.map((point) => ({ x: point.x * by.x, y: point.y * by.y })),
    };
  const { x, y, width, height } = thing.box;
  return {
    ...thing,
    box: { x: x * by.x, y: y * by.y, width: width * by.x, height: height * by.y },
  };
}

/** Gives shapes another box on the sheet. */
export function placedAt(page: Page, boxes: ReadonlyMap<string, Box>): Page {
  const family = familyOf(page.things);
  const scales = new Map<string, Point>();
  const spread = (id: string, by: Point): void => {
    for (const inner of family.within.get(id) ?? []) {
      scales.set(inner.id, by);
      if (inner.kind === 'shape' && inner.shape === 'group') spread(inner.id, by);
    }
  };
  for (const [id, box] of boxes) {
    const thing = family.byId.get(id);
    if (thing?.kind !== 'shape' || thing.shape !== 'group') continue;
    const { width, height } = thing.box;
    if (width > 0 && height > 0 && (width !== box.width || height !== box.height))
      spread(id, { x: box.width / width, y: box.height / height });
  }
  let laid: Scene | undefined;
  /** Where a text on a line is depends on the way of the line. */
  const seen = (shape: Shape): Placed => {
    if (!isOnLine(family, shape)) return placeOf(family, shape);
    laid ??= sceneOf(page, { measure: guessed, live: false });
    return laid.placed.get(shape.id) ?? placeOf(family, shape);
  };
  return patched(page, [...boxes.keys(), ...scales.keys()], (thing) => {
    const box = boxes.get(thing.id);
    const by = scales.get(thing.id);
    if (box === undefined) return by === undefined ? thing : scaled(thing, by);
    if (thing.kind !== 'shape') return thing;
    const now = seen(thing).box;
    // The way of its middle on the sheet, seen from inside the thing it lies in
    const way = turned(minus(middle(box), middle(now)), ZERO, -turnAround(page, thing));
    // On a line it is the middle that has a place, not the corner
    const isByMiddle = family.byId.get(thing.parent ?? '')?.kind === 'line';
    return {
      ...thing,
      box: {
        x: thing.box.x + way.x + (isByMiddle ? 0 : (now.width - box.width) / 2),
        y: thing.box.y + way.y + (isByMiddle ? 0 : (now.height - box.height) / 2),
        width: box.width,
        height: box.height,
      },
    };
  });
}

/** Turns shapes to an angle on the sheet. */
export const turnedTo = (page: Page, ids: readonly string[], rotation: number): Page =>
  patched(page, ids, (thing) => {
    if (thing.kind !== 'shape') return thing;
    const own = wholeTurn(rotation - turnAround(page, thing));
    return own === thing.rotation ? thing : { ...thing, rotation: own };
  });

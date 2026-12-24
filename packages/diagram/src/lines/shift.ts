/** Lines between things that only moved have the same way as before, somewhere else: it need not be looked for again. */
import { minus, type Point } from '../canvas/geometry';
import type { Line } from '../model';
import type { Placed } from '../shapes/place';
import { sameEdges } from '../shapes/tableEdges';

/** How far a shape moved, when it did nothing else. */
export function shiftOf(before: Placed | undefined, now: Placed | undefined): Point | undefined {
  if (before === undefined || now === undefined) return undefined;
  const [a, b] = [before.shape, now.shape];
  const [drawnA, drawnB] = [before.ruled ?? a, now.ruled ?? b];
  const isSame =
    before.rotation === now.rotation &&
    before.box.width === now.box.width &&
    before.box.height === now.box.height &&
    a.shape === b.shape &&
    a.params === b.params &&
    a.image === b.image &&
    a.text === b.text &&
    a.link === b.link &&
    a.tooltip === b.tooltip &&
    a.data === b.data &&
    before.said === now.said &&
    drawnA.look === drawnB.look &&
    drawnA.textLook === drawnB.textLook &&
    a.flipX === b.flipX &&
    a.flipY === b.flipY &&
    sameEdges(before.edges, now.edges);
  return isSame ? minus(now.box, before.box) : undefined;
}

type Ends = { readonly from: Placed | undefined; readonly to: Placed | undefined };
/** How far the way of a line moved with both of its ends. */
export function wayShift(line: Line, before: Ends, now: Ends): Point | undefined {
  if (line.via.length > 0) return undefined;
  const [from, to] = [shiftOf(before.from, now.from), shiftOf(before.to, now.to)];
  const isTogether =
    from !== undefined &&
    to !== undefined &&
    Math.abs(from.x - to.x) < 1e-6 &&
    Math.abs(from.y - to.y) < 1e-6;
  return isTogether ? from : undefined;
}

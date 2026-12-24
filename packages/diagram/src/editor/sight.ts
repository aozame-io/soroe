/**
 * What of a large drawing is put on the screen: the things around the part in sight. The others are left out until the
 * view comes near them, so that what a move or a zoom costs goes by what is seen and not by how much there is.
 */
import { boxAround, grow, holdsBox, type Box } from '../canvas/geometry';
import type { Mark } from '../canvas/marks';
import type { Size, View } from '../canvas/view';
import type { Laid, Scene } from '../draw/scene';
import type { RichText, TextLook } from '../model';
import { asRuled, cornersOn, type Placed } from '../shapes/place';

/** With fewer things than this, all are drawn: leaving some out would save nothing. */
const FEW = 300;

export const sightOf = ({ x, y, scale }: View, { width, height }: Size): Box => ({
  x,
  y,
  width: width / scale,
  height: height / scale,
});

const meets = (a: Box, b: Box): boolean =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;

/** At most so far a text goes beyond its place, whether it is one long line or a line for each letter. */
const textRoom = (text: RichText, look: TextLook): number =>
  text.reduce((sum, run) => sum + run.text.length * (run.size ?? look.size), 0) * 1.25;

/** For the shadow, and for what a pointer can hit beside a thin line. */
const EDGE = 16;
function shapeReach(placed: Placed): Box {
  const { shape, box, rotation, said } = asRuled(placed);
  const { look, textLook } = shape;
  const { x, y } = textLook.beside;
  const beside = x === 0 && y === 0 ? 0 : Math.max(box.width, box.height);
  return grow(
    boxAround(cornersOn({ shape, box, rotation })) ?? box,
    EDGE + look.strokeWidth + beside + textRoom(said?.text ?? shape.text, textLook),
  );
}
function lineReach(laid: Laid): Box | undefined {
  const { points, said } = laid;
  const line = laid.ruled ?? laid.line;
  const { look, start, end, textAt, textBy } = line;
  const around = boxAround(points);
  if (around === undefined) return undefined;
  const arrows = 2 * (Math.max(start.size, end.size) + 3 * look.strokeWidth);
  const text =
    Math.abs(textAt.y) +
    Math.hypot(textBy.x, textBy.y) +
    textRoom(said?.text ?? line.text, line.textLook);
  return grow(around, EDGE + arrows + text);
}

const known = new WeakMap<Placed | Laid, Box>();
/** A box that a thing is drawn within. Larger than needed, which costs less than to miss a part of it. */
function reachOf(scene: Scene, id: string): Box | undefined {
  const placed = scene.placed.get(id);
  const drawn = placed ?? scene.lines.get(id);
  if (drawn === undefined) return undefined;
  const before = known.get(drawn);
  if (before !== undefined) return before;
  const box = 'line' in drawn ? lineReach(drawn) : shapeReach(drawn);
  if (box !== undefined) known.set(drawn, box);
  return box;
}

export type Seen = {
  /** The marks to draw: the same array as last time while nothing in it is another. */
  readonly marks: readonly Mark[];
  readonly has: (id: string) => boolean;
};

export function createSight(): (scene: Scene, view: View, screen: Size) => Seen {
  /** The part that is drawn, and the scale it was chosen at. */
  let part: { area: Box; scale: number } | undefined;
  let last: { scene: Scene; part: typeof part; seen: Seen } | undefined;
  /** It is larger than what is in sight, so that a small move of the view draws nothing anew. */
  const partFor = (view: View, screen: Size): typeof part => {
    const sight = sightOf(view, screen);
    if (part !== undefined && holdsBox(part.area, sight) && view.scale <= part.scale * 2)
      return part;
    return { area: grow(sight, Math.max(sight.width, sight.height) / 2), scale: view.scale };
  };
  return (scene, view, screen) => {
    // A place without a size is not laid out yet
    const isWhole = scene.order.length < FEW || screen.width === 0 || screen.height === 0;
    part = isWhole ? undefined : partFor(view, screen);
    if (last?.scene === scene && last.part === part) return last.seen;
    const area = part?.area;
    const has = (id: string): boolean => {
      if (area === undefined) return true;
      const reach = reachOf(scene, id);
      return reach === undefined || meets(reach, area);
    };
    const marks =
      area === undefined
        ? scene.marks
        : scene.order.flatMap(({ id }) => (has(id) ? (scene.markOf(id) ?? []) : []));
    last = { scene, part, seen: { marks, has } };
    return last.seen;
  };
}

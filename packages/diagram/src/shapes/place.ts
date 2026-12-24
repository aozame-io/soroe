/** Where everything of a page really is: each box in the thing it lies in, added up to a place on the sheet. */
import {
  add,
  boxAround,
  holds,
  middle,
  minus,
  turned,
  turnedCorners,
  type Box,
  type Point,
  wholeTurn,
} from '../canvas/geometry';
import type { Look, Page, Shape, Thing } from '../model';
import { formOf } from './forms';
import { isLane, paramsOf } from './lanes';
import { mapped, type Path } from './path';
import type { Said } from './saying';

export type Placed = {
  readonly shape: Shape;
  /** On the sheet, before it is turned. */
  readonly box: Box;
  readonly rotation: number;
  /** The lines around a cell of a table, which it has together with its neighbors. */
  readonly edges?: Edges | undefined;
  /** What it says, when that is not what is written in it. */
  readonly said?: Said | undefined;
  /** How it looks by the rules of the page, when that is not how it is made. */
  readonly ruled?: Shape | undefined;
};

/** The place with the shape as it is drawn. For everything but its look, `shape` is the one to ask. */
export const asRuled = (placed: Placed): Placed =>
  placed.ruled === undefined ? placed : { ...placed, shape: placed.ruled };

/** How one side of a cell is drawn. */
export type Edge = Pick<Look, 'stroke' | 'strokeWidth' | 'dash'>;
export type Edges = Readonly<
  Record<'top' | 'right' | 'bottom' | 'left', Edge | undefined> & {
    /** Around the title of a row, or below the one of a cell. */
    title: Edge | undefined;
  }
>;

/** The things of a page by their id, with those that lie in each, in their order. */
export type Family = {
  readonly byId: ReadonlyMap<string, Thing>;
  readonly within: ReadonlyMap<string | undefined, readonly Thing[]>;
};
const families = new WeakMap<Page['things'], Family>();

export function familyOf(things: Page['things']): Family {
  const known = families.get(things);
  if (known !== undefined) return known;
  const byId = new Map(things.map((thing) => [thing.id, thing]));
  const within = new Map<string | undefined, Thing[]>();
  for (const thing of things) {
    // What lies in something that is not there would never be seen
    const parent = thing.parent !== undefined && byId.has(thing.parent) ? thing.parent : undefined;
    const list = within.get(parent);
    if (list === undefined) within.set(parent, [thing]);
    else list.push(thing);
  }
  const family = { byId, within };
  families.set(things, family);
  return family;
}

/** What a thing lies in, from the nearest outwards. A file may hold a circle, which ends here. */
export function around(family: Family, thing: Thing): Thing[] {
  const found: Thing[] = [];
  let parent = thing.parent === undefined ? undefined : family.byId.get(thing.parent);
  while (parent !== undefined && !found.includes(parent) && parent !== thing) {
    found.push(parent);
    parent = parent.parent === undefined ? undefined : family.byId.get(parent.parent);
  }
  return found;
}

/** The thing and all that lies in it, however deep. */
export function withInner(family: Family, ids: Iterable<string>): Set<string> {
  const found = new Set<string>();
  const left = [...ids];
  for (let id = left.pop(); id !== undefined; id = left.pop()) {
    if (found.has(id)) continue;
    found.add(id);
    left.push(...(family.within.get(id) ?? []).map((thing) => thing.id));
  }
  return found;
}

/** What is seen in the place of a thing: the folded container that it lies in, or itself. */
export function seenAs(family: Family, id: string): string {
  const thing = family.byId.get(id);
  if (thing === undefined) return id;
  return around(family, thing).findLast((one) => one.kind === 'shape' && one.collapsed)?.id ?? id;
}
export const isShown = (family: Family, thing: Thing): boolean =>
  !thing.hidden &&
  around(family, thing).every((one) => !one.hidden && !(one.kind === 'shape' && one.collapsed));
/** Whether it stands on a line, as a text of it does: its place is counted along the line, so it stays with it. */
export const isOnLine = (family: Family, thing: Thing): boolean =>
  around(family, thing).some((outer) => outer.kind === 'line');
export const isLocked = (family: Family, thing: Thing): boolean =>
  thing.locked || around(family, thing).some((one) => one.locked);

/** Asks where along a line a text of it stands. Lines are laid after the boxes, so this comes from outside. */
export type OnLine = (id: string, placed: Point) => Point;

/** The place of a shape on the sheet. */
export function placeOf(family: Family, shape: Shape, onLine?: OnLine): Placed {
  let { box } = shape;
  let { rotation } = shape;
  let inner: Shape = shape;
  for (const outer of around(family, shape)) {
    if (outer.kind === 'layer') break;
    if (outer.kind === 'line') {
      const spot = onLine?.(outer.id, inner.placed ?? { x: 0, y: 0 }) ?? { x: 0, y: 0 };
      box = {
        ...box,
        x: spot.x + box.x - (inner === shape ? box.width / 2 : 0),
        y: spot.y + box.y - (inner === shape ? box.height / 2 : 0),
      };
      break;
    }
    if (inner.placed !== undefined)
      box = {
        ...box,
        x: box.x + inner.placed.x * outer.box.width,
        y: box.y + inner.placed.y * outer.box.height,
      };
    if (outer.rotation !== 0) {
      // Turned with what it lies in: its middle goes around the middle of that
      const center = middle({ ...outer.box, x: 0, y: 0 });
      const spot = turned(middle(box), center, outer.rotation);
      box = { ...box, x: spot.x - box.width / 2, y: spot.y - box.height / 2 };
      rotation += outer.rotation;
    }
    box = { ...box, ...add(box, outer.box) };
    inner = outer;
  }
  return { shape, box, rotation: wholeTurn(rotation) };
}

/** How the points of a form, drawn from the corner of its box, get to their place on it. */
function putting({ params, flipX, flipY }: Shape, { width, height }: Box): (point: Point) => Point {
  const turns = params['turns'] ?? 0;
  const lies = turns % 2 === 1;
  // Drawn as wide as it is after the quarter turns, around the same middle
  const drawn = { x: (lies ? height : width) / 2, y: (lies ? width : height) / 2 };
  return ({ x, y }) => {
    const flat = turned({ x: x - drawn.x, y: y - drawn.y }, { x: 0, y: 0 }, turns * 90);
    return {
      x: width / 2 + (flipX ? -flat.x : flat.x),
      y: height / 2 + (flipY ? -flat.y : flat.y),
    };
  };
}
/** The size a form is drawn in: with a quarter turn, width and height change places. */
export const drawnSize = (shape: Shape, { width, height }: Box): [number, number] =>
  (shape.params['turns'] ?? 0) % 2 === 1 ? [height, width] : [width, height];

/** A path of a form as it stands in its box, from the corner of that. */
export const settled = (shape: Shape, box: Box, path: Path): Path =>
  mapped(path, putting(shape, box));

/** The part of the box that the text has, from the corner of the box. */
export function textBox({ shape, box, edges }: Placed): Box {
  const { inside } = formOf(shape.shape);
  const whole = { x: 0, y: 0, width: box.width, height: box.height };
  if (inside === undefined) return whole;
  const area = inside(...drawnSize(shape, box), paramsOf(shape));
  // A lane in a table that has no title is a cell like the others
  if (edges !== undefined && (area.width === 0 || area.height === 0)) return whole;
  const put = putting(shape, box);
  const corners = [put(area), put({ x: area.x + area.width, y: area.y + area.height })];
  return boxAround(corners) ?? area;
}

/** The corners of the shape on the sheet, as it is turned. */
export const cornersOn = ({ box, rotation }: Placed): Point[] => turnedCorners(box, rotation);

export const isOn = ({ box, rotation }: Placed, point: Point): boolean =>
  holds(box, turned(point, middle(box), -rotation));

/** Whether a pointer there means the shape. Of an open lane that is its title: the rest is for what lies in it. */
export function isHit(placed: Placed, point: Point): boolean {
  if (!isOn(placed, point)) return false;
  const { shape, box, rotation } = placed;
  return (
    !isLane(shape) ||
    shape.collapsed ||
    holds(textBox(placed), minus(turned(point, middle(box), -rotation), box))
  );
}

/** A place on the shape, given as parts of its width and height. */
export const pointOn = ({ box, rotation }: Placed, part: Point): Point =>
  turned({ x: box.x + part.x * box.width, y: box.y + part.y * box.height }, middle(box), rotation);

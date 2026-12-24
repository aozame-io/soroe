/** What lies over the drawing while it is edited: frames, handles and guides. In pixels of the screen, at every zoom. */
import {
  add,
  boxAround,
  distance,
  grow,
  middle,
  turned,
  type Box,
  type Point,
} from '../canvas/geometry';
import { cursorOf, handleAt, HANDLES, isHandle, type Handle } from '../canvas/handles';
import { mark, type Mark } from '../canvas/marks';
import type { GuideLine } from '../canvas/snapping';
import { toScreen, type View } from '../canvas/view';
import { boundsOfAll, type Scene } from '../draw/scene';
import { bendsOf } from '../lines/bends';
import { cornersOn, type Placed } from '../shapes/place';
import { spotOf } from '../shapes/tables';
import { textSpot } from './bending';
import type { Side } from './edits';
import { foldSigns } from './foldSigns';
import { grip, reachOf } from './grips';
import { portsOf } from './ports';

export type Guides = {
  /** The frame that is being drawn around things, on the sheet. */
  readonly marquee?: Box | undefined;
  /** The shape that a line would end at. */
  readonly target?: Placed | undefined;
  /** The container that what is dragged would go into. */
  readonly home?: Placed | undefined;
  /** Along these what is dragged lines up with something. */
  readonly lines?: readonly GuideLine[] | undefined;
};
export type OverlayOptions = {
  scene: Scene;
  view: View;
  selection: readonly string[];
  /** Whether a thing is near enough to what is in sight to be drawn. */
  seen: (id: string) => boolean;
  guides: Guides;
  /** Handles are left out while something is dragged or typed, and for a drawing that is only read. */
  handles: boolean;
  /** A finger needs more to hit than a mouse. */
  touch: boolean;
};

const text = (points: readonly Point[]): string =>
  points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** The frame of the chosen things, on the screen: turned with the shape when it is only one. */
type Frame = { readonly box: Box; readonly rotation: number };
function frameOf(scene: Scene, view: View, selection: readonly string[]): Frame | undefined {
  const only = selection.length === 1 ? scene.placed.get(selection[0] ?? '') : undefined;
  const box = only?.box ?? boundsOfAll(scene, selection);
  if (box === undefined) return undefined;
  const corner = toScreen(view, box);
  return {
    box: { ...corner, width: box.width * view.scale, height: box.height * view.scale },
    rotation: only?.rotation ?? 0,
  };
}

const SMALL = 28;
const visible = (handle: Handle, { width, height }: Box): boolean => {
  const [across, down] = HANDLES[handle];
  if (across === 0) return width >= SMALL;
  if (down === 0) return height >= SMALL;
  return true;
};

/** Far enough apart that there is a place between the handles to take a small thing by. */
function roomy({ box, rotation }: Frame, touch: boolean): Frame {
  const least = 2 * reachOf(touch) + 20;
  const [across, down] = [box.width, box.height].map((size) => Math.max(0, (least - size) / 2));
  if (across === undefined || down === undefined || across + down === 0) return { box, rotation };
  const { x, y, width, height } = box;
  return {
    box: { x: x - across, y: y - down, width: width + 2 * across, height: height + 2 * down },
    rotation,
  };
}

function sizeHandles({ box, rotation }: Frame, touch: boolean): Mark[] {
  const center = middle(box);
  return Object.keys(HANDLES).flatMap((name) => {
    if (!isHandle(name) || !visible(name, box)) return [];
    const at = turned(handleAt(box, name), center, rotation);
    const square = mark('rect', {
      x: at.x - 4,
      y: at.y - 4,
      width: 8,
      height: 8,
      rx: 2,
      'data-part': 'handle',
      transform:
        rotation === 0
          ? undefined
          : `rotate(${String(rotation)} ${at.x.toFixed(1)} ${at.y.toFixed(1)})`,
    });
    const cursor = `cursor: ${cursorOf(name, rotation)}`;
    return [grip(at, { 'data-handle': name, style: cursor }, touch, square)];
  });
}

const SIDES: readonly { side: Side; handle: Handle; by: Point; turn: number }[] = [
  { side: 'n', handle: 'n', by: { x: 0, y: -1 }, turn: 0 },
  { side: 'e', handle: 'e', by: { x: 1, y: 0 }, turn: 90 },
  { side: 's', handle: 's', by: { x: 0, y: 1 }, turn: 180 },
  { side: 'w', handle: 'w', by: { x: -1, y: 0 }, turn: 270 },
];
/** How far beside the frame the arrows stand that begin a line. */
const AWAY = 24;

function sideArrows({ box, rotation }: Frame, touch: boolean): Mark[] {
  const center = middle(box);
  const away = touch ? AWAY + 10 : AWAY;
  return SIDES.map(({ side, handle, by, turn }) => {
    const flat = add(handleAt(box, handle), { x: by.x * away, y: by.y * away });
    const at = turned(flat, center, rotation);
    const arrow = mark('path', {
      d: 'M0 -7 L6 0 H2.5 V7 H-2.5 V0 H-6 Z',
      'data-part': 'side',
      transform: `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${String(turn + rotation)})`,
    });
    return grip(at, { 'data-side': side }, touch, arrow);
  });
}

function turnHandle({ box, rotation }: Frame, touch: boolean): Mark {
  const away = touch ? AWAY + 6 : AWAY - 4;
  const flat = add(handleAt(box, 'ne'), { x: away, y: -away });
  const at = turned(flat, middle(box), rotation);
  return grip(
    at,
    { 'data-turn': '' },
    touch,
    mark('path', {
      d: 'M5 -3.5 A6 6 0 1 0 6 0 M5.5 -8 V-3.2 H0.8',
      'data-part': 'turn',
      transform: `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`,
    }),
  );
}

/** A piece shorter than this has no room for a handle between those at its ends, in pixels. */
const ROOM = 24;
function lineHandles({ scene, view, touch }: OverlayOptions, id: string): Mark[] {
  const laid = scene.lines.get(id);
  const [first, last] = [laid?.points[0], laid?.points.at(-1)];
  if (laid === undefined || first === undefined || last === undefined) return [];
  const { line, points } = laid;
  const dot = (point: Point, attrs: Mark['attrs'], r: number, part = 'handle'): Mark => {
    const at = toScreen(view, point);
    return grip(at, attrs, touch, mark('circle', { cx: at.x, cy: at.y, r, 'data-part': part }));
  };
  const bends = bendsOf(line, points).flatMap(({ kind, index, point, along }, i) => {
    const [a, b] = [points[index] ?? point, points[index + 1] ?? point];
    if (kind !== 'corner' && distance(a, b) * view.scale < ROOM) return [];
    const cursor = { x: 'ew-resize', y: 'ns-resize', any: 'move' }[along ?? 'any'];
    const attrs = { 'data-bend': i, style: `cursor: ${cursor}` };
    return [dot(point, attrs, 4, kind === 'corner' ? 'handle' : 'bend')];
  });
  // Under the text, which it would hide
  const below = { x: 0, y: line.textLook.size / 2 + 8 / view.scale };
  return [
    ...bends,
    ...(line.text.length === 0
      ? []
      : [dot(add(textSpot(laid), below), { 'data-text': '' }, 4, 'text')]),
    dot(first, { 'data-end': 'from' }, 5),
    dot(last, { 'data-end': 'to' }, 5),
  ];
}

function outline({ scene, view }: OverlayOptions, id: string): Mark[] {
  const placed = scene.placed.get(id);
  if (placed !== undefined) {
    const points = text(cornersOn(placed).map((corner) => toScreen(view, corner)));
    return [mark('polygon', { points, 'data-part': 'frame' })];
  }
  const points = scene.lines.get(id)?.points ?? [];
  return [
    mark('polyline', {
      points: text(points.map((one) => toScreen(view, one))),
      'data-part': 'way',
    }),
  ];
}

function handlesOf(options: OverlayOptions): Mark[] {
  const { scene, view, selection, touch } = options;
  const [only] = selection;
  if (only !== undefined && selection.length === 1 && scene.lines.has(only))
    return lineHandles(options, only);
  const hasShape = selection.some((id) => scene.placed.has(id));
  const own = frameOf(scene, view, selection);
  if (own === undefined || !hasShape) return [];
  const around = roomy(own, touch);
  const inTable = selection.filter((id) => spotOf(scene.family, scene.family.byId.get(id)));
  // The right and the lower edge of a cell pull its column and its row
  if (inTable.length > 0)
    return selection.length > 1
      ? []
      : sizeHandles(around, touch).filter(({ attrs }) =>
          ['e', 's', 'se'].includes(String(attrs['data-handle'])),
        );
  if (selection.length > 1) return sizeHandles(around, touch);
  return [...sideArrows(around, touch), turnHandle(around, touch), ...sizeHandles(around, touch)];
}

const frame = (box: Box, part: string): Mark => mark('rect', { ...box, 'data-part': part });

export function overlayOf(options: OverlayOptions): Mark {
  const { scene, view, selection, guides, handles } = options;
  const { marquee, target, home, lines = [] } = guides;
  const around = selection.length > 1 ? frameOf(scene, view, selection)?.box : undefined;
  const placeOn = (box: Box): Box =>
    boxAround([
      toScreen(view, box),
      toScreen(view, { x: box.x + box.width, y: box.y + box.height }),
    ]) ?? box;
  const edgeOf = (placed: Placed): Mark =>
    mark('polygon', {
      points: text(cornersOn(placed).map((corner) => toScreen(view, corner))),
      'data-part': 'target',
    });
  return mark('g', {}, [
    ...(handles ? foldSigns(options) : []),
    ...selection.filter(options.seen).flatMap((id) => outline(options, id)),
    ...(around === undefined ? [] : [frame(grow(around, 4), 'around')]),
    ...(home === undefined ? [] : [edgeOf(home)]),
    ...(target === undefined
      ? []
      : [
          edgeOf(target),
          ...portsOf(target).map(({ point }) => {
            const at = toScreen(view, point);
            return mark('circle', { cx: at.x, cy: at.y, r: 4, 'data-part': 'port' });
          }),
        ]),
    ...lines.map(({ from, to }) =>
      mark('polyline', {
        points: text([from, to].map((point) => toScreen(view, point))),
        'data-part': 'guide',
      }),
    ),
    ...(handles ? handlesOf(options) : []),
    ...(marquee === undefined ? [] : [frame(placeOn(marquee), 'marquee')]),
  ]);
}

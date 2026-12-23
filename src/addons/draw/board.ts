/** The drawings of the catalog, one for each story and docs page, and the tools that make them. */
import { canvasScale } from '../measure/overlay';
import { takeHands, type Hands } from './hands';
import { change, emptyHistory, type History, redo, undo } from './history';
import { createLaser, type Laser } from './laser';
import { createLayer, svgElement } from './layer';
import {
  constrained,
  distance,
  isStrokeKind,
  type Point,
  type Shape,
  type Stroke,
  touches,
} from './shapes';
import { type Act, type Can, historyKey, type Pen } from './shared';
import { openTextField, type TextField } from './textField';

/** A click is not quite still. */
const STILL = 4;
/** Between two points of a pen stroke. */
const FINE = 1.5;
const ERASER = 10;
const LASER = 6;

/** From the window to the page: a drawing scrolls with it. */
const toPage = ({ x, y }: Point): Point => ({ x: x + window.scrollX, y: y + window.scrollY });
/** As large on the screen when the catalog shows the canvas smaller. */
const sized = (n: number): number => n / canvasScale();

type Told = { can: (can: Can) => void; close: () => void };

export type Board = ReturnType<typeof createBoard>;

/** `within`: the part of the page to draw on, where the page is the catalog's own (see `createLayer`). */
export function createBoard(told: Told, within?: HTMLElement) {
  const layer = createLayer(within);
  /** A stroke that goes on beside the part to draw on ends at its edge. */
  const onPage = (at: Point): Point => {
    if (within === undefined) return toPage(at);
    const { left, top, right, bottom } = within.getBoundingClientRect();
    return toPage({
      x: Math.max(left, Math.min(right, at.x)),
      y: Math.max(top, Math.min(bottom, at.y)),
    });
  };
  const drawings = new Map<string, History<Shape>>();
  let page = '';
  let pen: Pen = { tool: 'none', color: '', width: 0 };
  /** The stroke that is being drawn. */
  let draft: Stroke | undefined;
  /** A click started it, and another one ends it. */
  let waiting = false;
  let erased: Set<Shape> | undefined;
  let lastErased: Point | undefined;
  let laser: Laser | undefined;
  let field: TextField | undefined;
  /** This click ended a text, and does not start another. */
  let endedText = false;
  let release: (() => void) | undefined;

  const drawing = (): History<Shape> => drawings.get(page) ?? emptyHistory();
  const draw = (): void => {
    layer.draw(
      drawing().now.filter((shape) => erased?.has(shape) !== true),
      draft,
    );
  };
  const set = (next: History<Shape>): void => {
    drawings.set(page, next);
    draw();
    told.can({
      undo: next.past.length > 0,
      redo: next.future.length > 0,
      clear: next.now.length > 0,
    });
  };
  const add = (shape: Shape): void => set(change(drawing(), [...drawing().now, shape]));

  const ring = svgElement('svg', { 'aria-hidden': 'true', 'data-cross': '' });
  const showRing = (at: Point): void => {
    const { x, y } = onPage(at);
    const circle = (stroke: string, width: number): SVGElement =>
      svgElement('circle', {
        cx: x,
        cy: y,
        r: sized(ERASER),
        fill: 'none',
        stroke,
        'stroke-width': sized(width),
      });
    ring.replaceChildren(circle('#fff', 4), circle('#1b1b1f', 1.5));
    if (!ring.isConnected) layer.root.append(ring);
  };

  const erase = (to: Point): void => {
    const from = lastErased ?? to;
    lastErased = to;
    // A fast move skips places
    const steps = Math.ceil(distance(from, to) / sized(ERASER / 2)) || 1;
    for (let i = 0; i <= steps; i += 1) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      for (const shape of drawing().now) {
        const offset = layer.offsetOf(shape);
        if (touches(shape, { x: x - offset.x, y: y - offset.y }, sized(ERASER))) erased?.add(shape);
      }
    }
    draw();
  };
  const drawTo = (p: Point, shift: boolean): void => {
    if (draft === undefined) return;
    const { kind, points } = draft;
    const [first = p] = points;
    if (kind !== 'pen')
      draft = { ...draft, points: [first, shift ? constrained(kind, first, p) : p] };
    else if (distance(points.at(-1) ?? first, p) >= sized(FINE))
      draft = { ...draft, points: [...points, p] };
    draw();
  };
  const finish = (): void => {
    const done = draft;
    draft = undefined;
    waiting = false;
    if (done !== undefined) add(done);
  };
  const write = (p: Point): void => {
    field = openTextField(layer.root, {
      ...p,
      color: pen.color,
      width: sized(pen.width),
      done: (text) => {
        field = undefined;
        if (text !== undefined) add(text);
      },
    });
  };

  const hands: Hands = {
    down(at, shift) {
      endedText = field !== undefined;
      field?.finish();
      layer.raise();
      const p = onPage(at);
      if (waiting) drawTo(p, shift);
      else if (isStrokeKind(pen.tool)) {
        draft = { kind: pen.tool, points: [p], color: pen.color, width: sized(pen.width) };
        draw();
      } else if (pen.tool === 'eraser') {
        erased = new Set();
        lastErased = undefined;
        erase(p);
      }
    },
    move(at, shift) {
      const p = onPage(at);
      if (pen.tool === 'laser') {
        laser ??= createLaser(layer.root, pen.color, sized(LASER));
        laser.move(p);
      }
      if (pen.tool === 'eraser') showRing(at);
      if (erased === undefined) drawTo(p, shift);
      else erase(p);
    },
    up(at, shift) {
      const p = onPage(at);
      if (pen.tool === 'text' && !endedText) write(p); // on the way up: iOS opens its keyboard only then
      if (erased !== undefined) {
        const gone = erased;
        erased = undefined;
        if (gone.size > 0)
          set(
            change(
              drawing(),
              drawing().now.filter((shape) => !gone.has(shape)),
            ),
          );
        return;
      }
      if (draft === undefined) return;
      drawTo(p, shift);
      const [from = p] = draft.points;
      // No drag: a line or a box goes on to the next click
      if (draft.kind !== 'pen' && !waiting && distance(from, p) < sized(STILL)) waiting = true;
      else finish();
    },
    leave() {
      laser?.stop();
      if (pen.tool === 'eraser') ring.remove();
    },
    busy: () => draft !== undefined || erased !== undefined,
    cancel() {
      const busy = hands.busy();
      draft = undefined;
      waiting = false;
      erased = undefined;
      if (busy) draw();
      return busy;
    },
    close: told.close,
    act: (what) => act(what),
  };

  const letGo = (): void => {
    field?.finish();
    hands.cancel();
    laser?.stop();
    laser = undefined;
    ring.remove();
  };
  function act(what: Act): void {
    letGo();
    const now = drawing();
    if (what === 'undo') set(undo(now));
    else if (what === 'redo') set(redo(now));
    else if (now.now.length > 0) set(change(now, []));
  }

  return {
    act,
    /** Takes a tool into the hand, or puts the drawing away. */
    take(next?: Pen): void {
      letGo();
      release?.();
      release = undefined;
      if (next === undefined) {
        layer.hide();
        return;
      }
      pen = next;
      const off = pen.tool === 'none';
      layer.glass.hidden = off;
      layer.glass.dataset['tool'] = pen.tool;
      layer.show();
      set(drawing());
      if (off) return;
      release = takeHands({
        glass: layer.glass,
        field: () => field?.el,
        hands,
        cross: { show: showRing, hide: () => ring.remove() },
        historyKey,
        within: within !== undefined,
      });
    },
    /** Another story or docs page is on screen. */
    open(id: string): void {
      if (id === page) return;
      letGo();
      page = id;
      set(drawing());
    },
  };
}

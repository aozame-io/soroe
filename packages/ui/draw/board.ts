/** The drawings on a surface, one for each page that it shows, and the tools that make them. */
import { takeHands, type Hands, type Reach } from './hands';
import { change, emptyHistory, type History, redo, undo } from './history';
import { createLaser, type Laser } from './laser';
import { svgElement } from './look';
import { type Act, type Can, historyKey, type Pen } from './pen';
import {
  constrained,
  distance,
  isStrokeKind,
  type Offset,
  type Point,
  type Shape,
  type Stroke,
  touches,
} from './shapes';
import { openTextField, type TextField } from './textField';

/** A click is not quite still. */
const STILL = 4;
/** Between two points of a pen stroke. */
const FINE = 1.5;
const ERASER = 10;
const LASER = 6;

export type Told = {
  /** What the buttons for the whole drawing can do now. */
  can?: (can: Can) => void;
  /** The user changed the drawing. */
  changed?: (shapes: readonly Shape[]) => void;
  /** Escape, with nothing to drop: the user is done drawing. */
  close?: () => void;
  /** What a screen reader calls the field for a text: `Text`. */
  label: () => string;
};

/** What is drawn on, and how a place in the window is one in the drawing. */
export type Surface = {
  glass: HTMLElement;
  /** For what is not a part of the drawing: the pointer, the field for a text. */
  root: ParentNode;
  /** The place in the drawing. */
  at: (p: Point) => Point;
  /** As large on the screen when the surface is shown smaller. */
  sized: (n: number) => number;
  /** Comes above what the page opened since. */
  raise: () => void;
  show: () => void;
  hide: () => void;
  draw: (shapes: readonly Shape[], draft?: Shape) => void;
  /** How far a shape is now from where it was drawn. */
  offsetOf: (shape: Shape) => Offset;
  hands: Reach;
};

export type Board = ReturnType<typeof createBoard>;

export function createBoard(told: Told, layer: Surface) {
  const { at: onPage, sized } = layer;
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
    told.can?.({
      undo: next.past.length > 0,
      redo: next.future.length > 0,
      clear: next.now.length > 0,
    });
  };
  /** What the user does, unlike the drawings that are only shown. */
  const edit = (next: History<Shape>): void => {
    const before = drawing().now;
    set(next);
    if (next.now !== before) told.changed?.(next.now);
  };
  const add = (shape: Shape): void => edit(change(drawing(), [...drawing().now, shape]));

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
    const passed = Array.from({ length: steps + 1 }, (_, i) => ({
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    }));
    drawing().now.forEach((shape) => {
      const offset = layer.offsetOf(shape);
      const isHit = passed.some(({ x, y }) =>
        touches(shape, { x: x - offset.x, y: y - offset.y }, sized(ERASER)),
      );
      if (isHit) erased?.add(shape);
    });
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
      label: told.label(),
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
          edit(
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
    close: () => told.close?.(),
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
    if (what === 'undo') edit(undo(now));
    else if (what === 'redo') edit(redo(now));
    else if (now.now.length > 0) edit(change(now, []));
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
        reach: layer.hands,
      });
    },
    /**
     * Shows a drawing that the app keeps, and starts its history anew. The one that is there already
     * keeps its history, also as a copy: an app gives back what it was told.
     */
    load(shapes: readonly Shape[]): void {
      const { now } = drawing();
      if (shapes === now || JSON.stringify(shapes) === JSON.stringify(now)) return;
      letGo();
      set({ past: [], now: shapes, future: [] });
    },
    /** Another page is on screen, with a drawing of its own. */
    open(id: string): void {
      if (id === page) return;
      letGo();
      page = id;
      set(drawing());
    },
  };
}

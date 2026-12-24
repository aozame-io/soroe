/** What the drags on the drawing do. Each shows a page that is no edit yet, and makes it one when it ends. */
import {
  add,
  bearing,
  boxFrom,
  holdsBox,
  middle,
  minus,
  type Box,
  type Point,
} from '../canvas/geometry';
import type { Drag, Pressed } from '../canvas/gestures';
import { moveOnGrid, onGrid } from '../canvas/grid';
import { follows, resized, type Handle } from '../canvas/handles';
import { framed, picked } from '../canvas/selection';
import { toSheet } from '../canvas/view';
import { boundsOf } from '../draw/scene';
import { newLine } from '../file/fresh';
import { newId, type End, type Page } from '../model';
import { copyOf } from './copies';
import type { Editor } from './editor';
import { inserted, layerOf, moved, withLine } from './edits';
import type { Guides } from './overlay';
import { meant } from './picking';
import { aimAt } from './ports';
import { placedAt, turnedTo } from './sizes';

export type DragTools = {
  editor: Editor;
  guide: (guides: Guides) => void;
};

/** Size of the grid that things keep to; none while Ctrl or ⌘ is held. */
const gridOf = (page: Page, at?: Pressed): number =>
  page.grid && at?.mod !== true ? page.gridSize : 0;
const sheetAt = (editor: Editor, at: Pressed): Point => toSheet(editor.state().view, at.at);

/** Moves what is chosen; with Alt, a copy of it. A press that does not move chooses the thing itself. */
export function moving({ editor }: DragTools, from: Pressed, id: string): Drag {
  const before = editor.selection();
  const isChosen = before.includes(id);
  if (!isChosen) editor.select(picked(before, id, from.shift));
  const page = editor.page();
  const ids = editor.selection();
  const start = sheetAt(editor, from);
  const corner = editor.bounds(ids) ?? { x: 0, y: 0 };
  const copy = copyOf(page, ids, { x: 0, y: 0 });
  let last: { page: Page; ids: readonly string[] } = { page, ids };
  return {
    move(at) {
      const way = minus(sheetAt(editor, at), start);
      const flat = Math.abs(way.x) > Math.abs(way.y) ? { x: way.x, y: 0 } : { x: 0, y: way.y };
      const by = moveOnGrid(corner, at.shift ? flat : way, gridOf(page, at));
      last = at.alt
        ? { page: moved(copy.page, copy.ids, by), ids: copy.ids }
        : { page: moved(page, ids, by), ids };
      editor.draft(last.page);
    },
    end(at, hasMoved) {
      if (hasMoved) editor.edit(() => last.page, { select: last.ids });
      else if (at.shift && isChosen) editor.select(before.filter((other) => other !== id));
      else if (isChosen && !at.shift) editor.select([meant(editor.scene(), id, [id]) ?? id]);
    },
    cancel() {
      editor.draft(undefined);
    },
  };
}

/** Pulls what is chosen larger or smaller. */
export function resizing({ editor }: DragTools, from: Pressed, handle: Handle): Drag {
  const page = editor.page();
  const scene = editor.scene();
  const ids = editor.selection();
  const start = sheetAt(editor, from);
  const [only] = ids;
  const single = ids.length === 1 && only !== undefined ? scene.placed.get(only) : undefined;
  const boxes = new Map<string, Box>(
    ids.flatMap((id) => {
      const placed = scene.placed.get(id);
      return placed === undefined ? [] : [[id, placed.box]];
    }),
  );
  const whole = single?.box ?? editor.bounds(ids);
  let last = page;
  return {
    move(at) {
      if (whole === undefined) return;
      const grid = gridOf(page, at);
      const to = resized(whole, handle, minus(sheetAt(editor, at), start), {
        rotation: single?.rotation ?? 0,
        keepsRatio: at.shift || single?.shape.shape === 'image',
        fromMiddle: at.alt,
        snap: (length) => onGrid(length, grid),
      });
      last = placedAt(
        page,
        new Map(
          Array.from(boxes, ([id, box]) => [
            id,
            single === undefined ? follows(box, whole, to) : to,
          ]),
        ),
      );
      editor.draft(last);
    },
    end(_, hasMoved) {
      if (hasMoved) editor.edit(() => last);
    },
    cancel() {
      editor.draft(undefined);
    },
  };
}

/** Turns the chosen shape around its middle. */
export function turning({ editor }: DragTools, from: Pressed): Drag | undefined {
  const page = editor.page();
  const [id] = editor.selection();
  const placed = id === undefined ? undefined : editor.scene().placed.get(id);
  if (id === undefined || placed === undefined) return undefined;
  const center = middle(placed.box);
  const start = bearing(center, sheetAt(editor, from));
  let last = page;
  return {
    move(at) {
      const angle = placed.rotation + bearing(center, sheetAt(editor, at)) - start;
      last = turnedTo(page, [id], onGrid(angle, at.shift ? 15 : 1));
      editor.draft(last);
    },
    end(_, hasMoved) {
      if (hasMoved) editor.edit(() => last);
    },
    cancel() {
      editor.draft(undefined);
    },
  };
}

/** Draws a frame, and chooses what is wholly in it. */
export function framing({ editor, guide }: DragTools, from: Pressed): Drag {
  const start = sheetAt(editor, from);
  const before = editor.selection();
  const scene = editor.scene();
  const inside = (marquee: Box): string[] => {
    const found = scene.order.flatMap((thing) => {
      const box = thing.kind === 'layer' ? undefined : boundsOf(scene, thing.id);
      const id =
        box !== undefined && holdsBox(marquee, box) ? meant(scene, thing.id, []) : undefined;
      return id ?? [];
    });
    return [...new Set(found)];
  };
  return {
    move(at) {
      const marquee = boxFrom(start, sheetAt(editor, at));
      editor.select(framed(before, inside(marquee), at.shift));
      guide({ marquee });
    },
    end(at, hasMoved) {
      guide({});
      if (!hasMoved && !at.shift) editor.select([]);
    },
    cancel() {
      guide({});
      editor.select(before);
    },
  };
}

const NEAR = 12;
/** How near a fixed place of a shape a line has to come to be held there: in pixels, at every zoom. */
export const nearOf = (editor: Editor, touch: boolean): number =>
  (touch ? 2 * NEAR : NEAR) / editor.state().view.scale;

export type Ended = {
  /** The line that is there now, and whether it ends at a shape. */
  readonly line: string;
  readonly to: End;
};
/** Draws a line from a shape or a free point to where the pointer goes. `click` is a press that went nowhere. */
export function linking(
  { editor, guide }: DragTools,
  from: End,
  { click, ended }: { click?: () => void; ended?: (line: Ended) => void } = {},
): Drag {
  const page = editor.page();
  const scene = editor.scene();
  const line = { ...newLine(layerOf(page), from, from), id: newId() };
  let last: { page: Page; to: End } | undefined;
  // A line back to its own shape is meant only after the pointer was outside of it
  let hasLeft = from.thing === undefined;
  const stop = (): void => {
    guide({});
    editor.draft(undefined);
  };
  return {
    move(at) {
      const { end, over } = aimAt(scene, sheetAt(editor, at), {
        near: nearOf(editor, at.touch),
        grid: gridOf(page, at),
        without: hasLeft ? undefined : from.thing,
      });
      const self = from.thing === undefined ? undefined : scene.placed.get(from.thing);
      hasLeft ||= self !== undefined && over !== self && isAway(self.box, sheetAt(editor, at));
      last = { page: inserted(page, [{ ...line, to: end }]), to: end };
      guide({ target: over });
      editor.draft(last.page);
    },
    end(_, hasMoved) {
      stop();
      if (!hasMoved) click?.();
      else if (last !== undefined) {
        const made = last;
        editor.edit(() => made.page, { select: [line.id] });
        ended?.({ line: line.id, to: made.to });
      }
    },
    cancel: stop,
  };
}
const isAway = (box: Box, { x, y }: Point): boolean =>
  x < box.x || y < box.y || x > box.x + box.width || y > box.y + box.height;

/** Takes an end of a line to another place. */
export function reconnecting({ editor, guide }: DragTools, which: 'from' | 'to'): Drag | undefined {
  const page = editor.page();
  const scene = editor.scene();
  const [id] = editor.selection();
  const laid = id === undefined ? undefined : scene.lines.get(id);
  if (id === undefined || laid === undefined) return undefined;
  let last = page;
  const stop = (): void => {
    guide({});
    editor.draft(undefined);
  };
  return {
    move(at) {
      const { end, over } = aimAt(scene, sheetAt(editor, at), {
        near: nearOf(editor, at.touch),
        grid: gridOf(page, at),
      });
      // The points of a line are counted from the corner of what it lies in
      const own = end.point === undefined ? end : { ...end, point: minus(end.point, laid.origin) };
      last = withLine(page, [id], { [which]: own });
      guide({ target: over });
      editor.draft(last);
    },
    end(_, hasMoved) {
      stop();
      if (hasMoved) editor.edit(() => last);
    },
    cancel: stop,
  };
}

/** Where a new shape goes that is let go at a point: its middle there, its corner on the grid. */
export function boxAt(page: Page, point: Point, size: { width: number; height: number }): Box {
  const corner = add(point, { x: -size.width / 2, y: -size.height / 2 });
  const grid = gridOf(page);
  return { x: onGrid(corner.x, grid), y: onGrid(corner.y, grid), ...size };
}

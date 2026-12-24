/** Dragging what is chosen to another place: on the grid, or in line with what stands around it. */
import { add, minus, type Box } from '../canvas/geometry';
import type { Drag, Pressed } from '../canvas/gestures';
import { moveOnGrid } from '../canvas/grid';
import { picked } from '../canvas/selection';
import { snapped } from '../canvas/snapping';
import { boundsOf, type Scene } from '../draw/scene';
import type { Page, Thing } from '../model';
import { around as outerOf, withInner, type Family } from '../shapes/place';
import { copyOf } from './copies';
import { gridOf, sheetAt, type DragTools } from './drags';
import { moved } from './edits';
import { meant } from './picking';

const isOnLine = (family: Family, thing: Thing): boolean =>
  outerOf(family, thing).some((outer) => outer.kind === 'line');

/** How near a shape has to come to another to line up with it, in pixels. */
const SNAP = 6;
/** The boxes of the shapes that a drag of these can line up with. */
function standing(scene: Scene, ids: readonly string[]): { all: Box[]; others: Box[] } {
  const going = withInner(scene.family, ids);
  const boxes = (without: ReadonlySet<string>): Box[] =>
    [...scene.placed.values()].flatMap(({ shape }) =>
      without.has(shape.id) || shape.shape === 'group' || isOnLine(scene.family, shape)
        ? []
        : (boundsOf(scene, shape.id) ?? []),
    );
  return { all: boxes(new Set()), others: boxes(going) };
}

/** Moves what is chosen; with Alt, a copy of it. A press that does not move chooses the thing itself. */
export function moving({ editor, guide }: DragTools, from: Pressed, id: string): Drag {
  const before = editor.selection();
  const isChosen = before.includes(id);
  if (!isChosen) editor.select(picked(before, id, from.shift));
  const page = editor.page();
  const ids = editor.selection();
  const start = sheetAt(editor, from);
  const box = editor.bounds(ids);
  const around = standing(editor.scene(), ids);
  const copy = copyOf(page, ids, { x: 0, y: 0 }, editor.layer());
  let last: { page: Page; ids: readonly string[] } = { page, ids };
  return {
    move(at) {
      const way = minus(sheetAt(editor, at), start);
      const flat = Math.abs(way.x) > Math.abs(way.y) ? { x: way.x, y: 0 } : { x: 0, y: way.y };
      const to = at.shift ? flat : way;
      const onto =
        box === undefined || at.mod
          ? undefined
          : snapped({ ...box, ...add(box, to) }, at.alt ? around.all : around.others, {
              reach: SNAP / editor.state().view.scale,
              axes: (['x', 'y'] as const).filter((axis) => to[axis] !== 0),
            });
      const grid = moveOnGrid(box ?? to, to, gridOf(page, at));
      // Something to line up with comes before the grid
      const by = {
        x: onto?.x === undefined ? grid.x : to.x + onto.x,
        y: onto?.y === undefined ? grid.y : to.y + onto.y,
      };
      guide({ lines: onto?.lines });
      last = at.alt
        ? { page: moved(copy.page, copy.ids, by), ids: copy.ids }
        : { page: moved(page, ids, by), ids };
      editor.draft(last.page);
    },
    end(at, hasMoved) {
      guide({});
      if (hasMoved) editor.edit(() => last.page, { select: last.ids });
      else if (at.shift && isChosen) editor.select(before.filter((other) => other !== id));
      else if (isChosen && !at.shift) editor.select([meant(editor.scene(), id, [id]) ?? id]);
    },
    cancel() {
      guide({});
      editor.draft(undefined);
    },
  };
}

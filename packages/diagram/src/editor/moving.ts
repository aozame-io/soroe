/** Dragging what is chosen to another place: on the grid, or in line with what stands around it. */
import { add, minus, type Box } from '../canvas/geometry';
import type { Drag, Pressed } from '../canvas/gestures';
import { moveOnGrid } from '../canvas/grid';
import { snapped } from '../canvas/snapping';
import { boundsOf, type Scene } from '../draw/scene';
import type { Page } from '../model';
import { isOnLine, withInner, type Placed } from '../shapes/place';
import { containerAt, rehomed } from './containers';
import { copyOf, topmost } from './copies';
import { gridOf, sheetAt, type DragTools } from './drags';
import { moved } from './edits';
import { chosenBy, meant } from './picking';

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

/** What is let go over a container goes into it, and what is let go beside its own comes out. */
const settled = (next: Page, going: readonly string[], home: Placed | undefined): Page =>
  rehomed(next, going, home?.shape.id);

/** Moves what is chosen; with Alt, a copy of it. A press that does not move chooses the thing itself. */
export function moving({ editor, guide }: DragTools, from: Pressed, id: string): Drag {
  const before = editor.selection();
  const isChosen = before.includes(id);
  if (!isChosen) editor.select(chosenBy(editor.scene(), before, id, { adds: from.shift }));
  const page = editor.page();
  const ids = editor.selection();
  const start = sheetAt(editor, from);
  // Of a chosen cell it is the table that goes
  const top = topmost(page, ids);
  const box = editor.bounds(top);
  const around = standing(editor.scene(), top);
  const copy = copyOf(page, ids, { x: 0, y: 0 }, editor.layer());
  const still = editor.scene();
  const own = withInner(still.family, top);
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
      const home = containerAt(still, sheetAt(editor, at), at.alt ? undefined : own);
      guide({ lines: onto?.lines, home });
      last = at.alt
        ? { page: settled(moved(copy.page, copy.ids, by), copy.ids, home), ids: copy.ids }
        : { page: settled(moved(page, top, by), top, home), ids };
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

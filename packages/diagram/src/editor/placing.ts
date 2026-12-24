/** What is dragged in from outside the drawing: shown where it would land, and put there. */
import type { Point } from '../canvas/geometry';
import type { Commands, Stamp } from './commands';
import { containerAt } from './containers';
import type { DragTools } from './drags';

type Spot = { readonly clientX: number; readonly clientY: number };

/** With `drops` it stays on the page; until then there is only a draft of it, and none outside the drawing. */
export const placing =
  (
    host: HTMLElement,
    { editor, guide }: DragTools,
    commands: Commands,
    pointOf: (at: Spot) => Point,
  ) =>
  (what: Stamp, at: Spot, drops: boolean): void => {
    const box = host.getBoundingClientRect();
    const isOver =
      at.clientX >= box.left &&
      at.clientX <= box.right &&
      at.clientY >= box.top &&
      at.clientY <= box.bottom;
    editor.draft(undefined);
    const point = pointOf(at);
    const home = isOver && !drops ? containerAt(editor.scene(), point) : undefined;
    guide({ home });
    if (!isOver || editor.state().fixed) return;
    if (drops) {
      host.focus({ preventScroll: true });
      commands.add(what, point);
    } else editor.draft(commands.withNew(what, point, home).page);
  };

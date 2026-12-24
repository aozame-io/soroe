/** The keyboard on the drawing. */
import type { Point } from '../canvas/geometry';
import type { Commands } from './commands';
import { isComposing } from './composing';
import type { Editor } from './editor';
import type { Side } from './edits';

const ARROWS: Readonly<Record<string, Point & { side: Side }>> = {
  ArrowUp: { x: 0, y: -1, side: 'n' },
  ArrowRight: { x: 1, y: 0, side: 'e' },
  ArrowDown: { x: 0, y: 1, side: 's' },
  ArrowLeft: { x: -1, y: 0, side: 'w' },
};
/** An arrow key moves the sheet by so many pixels while nothing is chosen. */
const SCROLL = 60;

export type KeyOptions = {
  editor: Editor;
  commands: Commands;
  /** Takes back a drag; `false` when there is none. */
  cancel: () => boolean;
  /** Ctrl+S. Left out, the key is the browser's. */
  save: (() => void) | undefined;
  /** Ctrl+F. */
  search: () => void;
};

function arrow({ editor, commands }: KeyOptions, event: KeyboardEvent): boolean {
  const way = ARROWS[event.key];
  if (way === undefined || event.ctrlKey || event.metaKey) return false;
  const { view, fixed } = editor.state();
  if (editor.selection().length === 0 || fixed) {
    editor.set({
      view: {
        ...view,
        x: view.x + (way.x * SCROLL) / view.scale,
        y: view.y + (way.y * SCROLL) / view.scale,
      },
    });
    return true;
  }
  if (event.altKey) {
    if (!event.shiftKey) return false;
    commands.continue(way.side);
    return true;
  }
  if (commands.stepInTable(way)) return true;
  const { grid, gridSize } = editor.page();
  // One step of the grid, and with Shift the finest one
  const step = event.shiftKey || !grid ? 1 : gridSize;
  commands.nudge({ x: way.x * step, y: way.y * step });
  return true;
}

function withCtrl({ editor, commands, save, search }: KeyOptions, event: KeyboardEvent): boolean {
  const key = event.key.toLowerCase();
  if (event.altKey) return false;
  if (key === 'z') {
    if (event.shiftKey) editor.redo();
    else editor.undo();
    return true;
  }
  if (event.shiftKey) {
    if (key === 'f') commands.arrange('front');
    else if (key === 'b') commands.arrange('back');
    else if (key === 'u') commands.ungroup();
    else return false;
    return true;
  }
  if (key === 'y') editor.redo();
  else if (key === 'a') commands.selectAll();
  else if (key === 'd') commands.duplicate();
  else if (key === 'g') commands.group();
  else if (key === 'l') commands.lock();
  else if (key === 'f') search();
  else if (key === 's' && save !== undefined) save();
  else return false;
  return true;
}

function single(options: KeyOptions, event: KeyboardEvent): boolean {
  const { editor, commands, cancel } = options;
  const [only, second] = editor.selection();
  switch (event.key) {
    case 'Escape': {
      if (cancel()) return true;
      if (editor.state().tool !== 'select') editor.set({ tool: 'select' });
      else if (only === undefined) return false;
      else editor.select([]);
      return true;
    }
    case 'Delete':
    case 'Backspace': {
      commands.remove();
      return true;
    }
    case 'Tab': {
      // Goes through the things once one is chosen, and after the last one on to what follows the drawing
      return only !== undefined && commands.step(event.shiftKey ? -1 : 1);
    }
    case 'Enter':
    case 'F2': {
      if (only === undefined) return commands.step(1);
      if (second !== undefined) return true;
      if (editor.state().fixed) commands.follow(only);
      else commands.type(only);
      return true;
    }
    default: {
      return false;
    }
  }
}

/** Does what the key says. `true` when it was one of ours, which the browser then leaves alone. */
export function pressKey(options: KeyOptions, event: KeyboardEvent): boolean {
  const { editor, commands } = options;
  if (isComposing(event)) return false;
  if (arrow(options, event)) return true;
  if (event.ctrlKey || event.metaKey) return withCtrl(options, event);
  if (event.altKey) return false;
  if (event.shiftKey && event.code === 'Digit1') {
    commands.fit();
    return true;
  }
  if (single(options, event)) return true;
  const [only, second] = editor.selection();
  // A letter begins to type the text of the chosen thing. It lands in the field, which has the focus by then
  if (event.key.length === 1 && event.key !== ' ' && only !== undefined && second === undefined)
    commands.type(only);
  return false;
}

/** The field in which the text of a thing is typed, over the place where it stands. */
import { add, type Box, type Point } from '../canvas/geometry';
import { toScreen } from '../canvas/view';
import { besideLine } from '../lines/route';
import { plain, richOf, type RichText, type TextLook, type Thing } from '../model';
import { textBox } from '../shapes/place';
import { isComposing } from './composing';
import type { Editor } from './editor';
import { removed, withText } from './edits';

/** The typed text in the look that the whole of the old one had. */
export function retyped(before: RichText, typed: string): RichText {
  const [first] = before;
  if (typed === '' || first === undefined) return richOf(typed);
  const look = (run: typeof first): string => JSON.stringify({ ...run, text: '' });
  return before.every((run) => look(run) === look(first))
    ? [{ ...first, text: typed }]
    : richOf(typed);
}

type Place = { readonly box: Box; readonly look: TextLook };
/** The box on the sheet that the text has, before it is turned. */
function placeOf(editor: Editor, thing: Thing): Place | undefined {
  const scene = editor.scene();
  if (thing.kind === 'line') {
    const points = scene.lines.get(thing.id)?.points ?? [];
    const spot: Point = add(besideLine(points, thing.textAt), thing.textBy);
    return {
      look: (scene.lines.get(thing.id)?.ruled ?? thing).textLook,
      box: { x: spot.x - 70, y: spot.y - 10, width: 140, height: 20 },
    };
  }
  const placed = scene.placed.get(thing.id);
  if (thing.kind !== 'shape' || placed === undefined) return undefined;
  const { box } = placed;
  const { beside } = thing.textLook;
  const area = textBox(placed);
  const wide = Math.max(area.width, 60);
  return {
    look: (placed.ruled ?? thing).textLook,
    box: {
      x: box.x + area.x + (area.width - wide) / 2 + beside.x * box.width,
      y: box.y + area.y + beside.y * box.height,
      width: wide,
      height: area.height,
    },
  };
}

export type Typing = {
  /** Opens, moves or closes the field, as the state of the editor says. */
  draw: () => void;
  destroy: () => void;
};
export type TypingOptions = {
  className: string | undefined;
  label: () => string;
  /** The field is gone: the keyboard goes back to the drawing. */
  done: () => void;
  /** Tab was pressed: where the typing goes on, when there is such a place. */
  next?: ((id: string, by: 1 | -1) => void) | undefined;
};

export function createTyping(host: HTMLElement, editor: Editor, options: TypingOptions): Typing {
  let open: { id: string; field: HTMLTextAreaElement; before: RichText } | undefined;

  const place = (): void => {
    if (open === undefined) return;
    const { field } = open;
    const thing = editor.page().things.find((one) => one.id === open?.id);
    const found = thing === undefined ? undefined : placeOf(editor, thing);
    if (found === undefined) return;
    const { view } = editor.state();
    const { box, look } = found;
    const corner = toScreen(view, box);
    const size = Math.max(10, look.size * view.scale);
    Object.assign(field.style, {
      width: `${String(box.width * view.scale)}px`,
      fontSize: `${String(size)}px`,
      fontFamily: look.family,
      fontWeight: look.bold ? 'bold' : 'normal',
      fontStyle: look.italic ? 'italic' : 'normal',
      textAlign: look.align,
      height: '0px',
    });
    // As high as what is typed, around the same middle as the text it stands for
    const high = Math.max(field.scrollHeight, size * 1.2 + 6);
    const spare = box.height * view.scale - high;
    const down = { top: 0, middle: spare / 2, bottom: spare }[look.valign];
    Object.assign(field.style, {
      height: `${String(high)}px`,
      left: `${String(corner.x)}px`,
      top: `${String(corner.y + down)}px`,
    });
  };
  const close = (): void => {
    if (open === undefined) return;
    const { id, field, before } = open;
    open = undefined;
    const { value } = field;
    const hadFocus = field === field.ownerDocument.activeElement;
    field.remove();
    editor.set({ typing: undefined });
    const thing = editor.page().things.find((one) => one.id === id);
    const isGone = thing?.kind === 'shape' && thing.shape === 'text' && value.trim() === '';
    if (isGone) editor.edit((page) => removed(page, [id]));
    else if (value !== plain(before))
      editor.edit((page) => withText(page, id, retyped(before, value)));
    if (hadFocus) options.done();
  };
  const keys = (event: KeyboardEvent): void => {
    // Everything that is typed here is for the field, not for the drawing under it
    event.stopPropagation();
    // Enter and Escape of an input method choose or drop its suggestion
    if (isComposing(event)) return;
    const ends =
      event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey));
    if (!ends && event.key !== 'Tab') return;
    event.preventDefault();
    const id = open?.id;
    close();
    if (event.key === 'Tab' && id !== undefined) options.next?.(id, event.shiftKey ? -1 : 1);
  };
  const begin = (id: string, before: RichText): void => {
    const field = host.ownerDocument.createElement('textarea');
    if (options.className !== undefined) field.className = options.className;
    field.value = plain(before);
    field.rows = 1;
    field.setAttribute('aria-label', options.label());
    field.addEventListener('keydown', keys);
    field.addEventListener('input', place);
    field.addEventListener('blur', close);
    host.append(field);
    open = { id, field, before };
    place();
    field.focus({ preventScroll: true });
    field.select();
  };

  return {
    draw() {
      const { typing } = editor.state();
      if (open !== undefined && typing !== open.id) {
        // Undone or taken away from under the field: what was typed goes with it
        const { field } = open;
        open = undefined;
        field.remove();
      }
      const thing = editor.page().things.find((one) => one.id === typing);
      if (open === undefined && thing !== undefined) begin(thing.id, thing.text);
      else place();
    },
    // What was typed so far is kept: the app may take the editor away at any time
    destroy: close,
  };
}

/** What the tests of the editor share: an editor on the page, and a pointer and keys to use it with. */
import { flush, waitFor } from '../../../tests/dom';
import { all, draw, one } from '../../../tests/stage';
import { DiagramEditor } from '../src/diagramEditor';
import type { DiagramEditorProps } from '../src/diagramEditorProps';
import { plain, type Diagram, type Shape, type Thing } from '../src/model';

export { clear } from '../../../tests/stage';

type Mods = { shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; pointerType?: string };
export type Opened = {
  /** The drawing after the last edit. */
  now: () => Diagram;
  /** How many edits there were. */
  edits: () => number;
};

export const canvas = (): HTMLElement => one('[role="application"]');
/** What a screen reader is told; the search has a line of its own before it. */
export const said = (): string => all('[role="status"]').at(-1)?.textContent ?? '';

/** A window of 800 × 600, which happy-dom does not lay out by itself. */
export async function open(props: Partial<DiagramEditorProps> = {}): Promise<Opened> {
  const seen: Diagram[] = [];
  // Before the editor reads them: it fits the drawing into its window as it appears
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { value: 800, configurable: true });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { value: 600, configurable: true });
  HTMLElement.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600);
  HTMLElement.prototype.setPointerCapture = () => undefined;
  draw(DiagramEditor, {
    label: 'Test',
    locale: 'en',
    onChange(diagram: Diagram) {
      seen.push(diagram);
    },
    ...props,
  });
  // The drawing comes with an effect and a frame, and the buttons for it after them
  await waitFor(() => all('g[transform^="scale"]').length > 0);
  await flush();
  const first = props.diagram ?? props.defaultDiagram;
  return {
    now() {
      const diagram = seen.at(-1) ?? first;
      if (diagram === undefined) throw new Error('no drawing yet');
      return diagram;
    },
    edits: () => seen.length,
  };
}

/** The place on the screen of a point of the sheet, by the view the drawing is in. */
export function onScreen(x: number, y: number): [number, number] {
  const moved = one('g[transform^="scale"]').getAttribute('transform') ?? '';
  const [scale = 1, left = 0, top = 0] = Array.from(
    moved.matchAll(/-?[\d.]+(?:e-?\d+)?/gu),
    Number,
  );
  return [(x + left) * scale, (y + top) * scale];
}

/** A color of the drawing as it is on white paper: on the screen each has one for dark paper beside it. */
export const inked = (of: Element | null | undefined, name: 'fill' | 'stroke'): string | null =>
  of?.getAttribute(name)?.replace(/^light-dark\((?<light>.*), [^,]*\)$/u, '$<light>') ?? null;

/** The element a pointer at a thing, or at a handle, is over. */
export const thing = (id: string): Element => one(`[data-thing="${id}"]`);

function send(name: string, target: Element, at: [number, number], mods: Mods = {}): void {
  const [clientX, clientY] = at;
  target.dispatchEvent(
    new PointerEvent(name, {
      bubbles: true,
      cancelable: true,
      clientX,
      clientY,
      pointerId: 1,
      button: 0,
      pointerType: 'mouse',
      ...mods,
    }),
  );
}

/** Presses on `target`, goes through the points of the sheet, and lets go. */
export async function drag(
  target: Element,
  path: readonly (readonly [number, number])[],
  mods: Mods = {},
): Promise<void> {
  const places = path.map(([x, y]) => onScreen(x, y));
  const [first = [0, 0], ...rest] = places;
  send('pointerdown', target, first, mods);
  for (const place of rest) send('pointermove', canvas(), place, mods);
  send('pointerup', canvas(), places.at(-1) ?? first, mods);
  await flush();
}
export const press = (target: Element, x: number, y: number, mods: Mods = {}): Promise<void> =>
  drag(target, [[x, y]], mods);
export const pointer = send;

/** Presses a key on what has the focus. `true` when the editor took it. */
export async function key(name: string, mods: KeyboardEventInit = {}): Promise<boolean> {
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    cancelable: true,
    ...mods,
  });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await flush();
  return event.defaultPrevented;
}
export async function type(text: string): Promise<void> {
  const field = one('[role="application"] textarea');
  if (!(field instanceof HTMLTextAreaElement)) throw new TypeError('no field');
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
}
export async function click(name: string): Promise<void> {
  const button = all('button, summary').find(
    (one_) => one_.getAttribute('aria-label') === name || one_.textContent.trim() === name,
  );
  if (button === undefined) throw new Error(`no button ${name}`);
  button.click();
  await flush();
}

export const thingsOf = (diagram: Diagram, page = 0): readonly Thing[] =>
  (diagram.pages[page]?.things ?? []).filter((one_) => one_.kind !== 'layer');
export function shape(diagram: Diagram, id: string): Shape {
  const found = thingsOf(diagram).find((one_) => one_.id === id);
  if (found?.kind !== 'shape') throw new Error(`no shape ${id}`);
  return found;
}
export const textsOf = (diagram: Diagram): string[] =>
  thingsOf(diagram).map((one_) => plain(one_.text));

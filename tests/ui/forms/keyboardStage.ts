/** What the tests of the on-screen keyboard share: a field on the page, and fingers on the keys. Import it after `setupDom()`. */
import { flush } from '../../dom';
import { all, clear, one } from '../../stage';

type Field = HTMLInputElement | HTMLTextAreaElement;
let field: Field | undefined;
/** A field on the page, beside what is drawn. */
function fieldOf<T extends Field>(el: T, attrs: Record<string, string> = {}): T {
  el.id = 'field';
  Object.entries(attrs).forEach(([name, value]) => {
    el.setAttribute(name, value);
  });
  document.body.append(el);
  field = el;
  return el;
}
export const input = (attrs?: Record<string, string>): HTMLInputElement =>
  fieldOf(document.createElement('input'), attrs);

/** Takes away the keyboard and the field. For `afterEach`. */
export function tidy(): void {
  clear();
  field?.remove();
}
/** The field that was made last. */
export function lastField(): Field {
  if (field === undefined) throw new Error('no field yet');
  return field;
}

/** Until the effects have run, which Preact leaves for after the next frame. */
export const settle = (): Promise<void> => flush(120);
export const pointer = (type: string, init: PointerEventInit = {}): PointerEvent =>
  new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, ...init });
/** The click a browser sends after a pointer went down and up. */
export const byPointer = (): MouseEvent => new MouseEvent('click', { bubbles: true, detail: 1 });
export const keyOf = (name: string): HTMLElement =>
  all('button').find((el) => (el.getAttribute('aria-label') ?? el.textContent) === name) ??
  one(`[aria-label="${name}"]`);
/** A finger goes down on the key and lifts on it. */
export function tap(name: string): boolean {
  const key = keyOf(name);
  const isKept = key.dispatchEvent(pointer('pointerdown'));
  key.dispatchEvent(pointer('pointerup'));
  // The browser sends a click after it
  key.dispatchEvent(byPointer());
  return !isKept;
}
export async function press(...names: string[]): Promise<void> {
  const [name, ...rest] = names;
  if (name === undefined) return;
  tap(name);
  await flush(0);
  await press(...rest);
}

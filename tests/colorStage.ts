/** What the tests of the parts of a color picker share: a group that holds its color, keys, typing. */
import type { ComponentChildren, FunctionComponent } from '../vendor/preact';
import { draw, named } from './stage';

const { jsx } = await import('../vendor/preact');
const ui = await import('../packages/ui/jsx/index');

export { ui };
export const SWATCHES = [
  { value: '#ff0000', title: 'Red' },
  { value: '#00ff00', title: 'Green' },
  { value: '#0000ff', title: 'Blue' },
];
export const field = (name: string): HTMLInputElement => named(name) as HTMLInputElement;
export const key = (el: Element, name: string, shiftKey = false): Event => {
  const event = Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), {
    key: name,
    shiftKey,
  });
  el.dispatchEvent(event);
  return event;
};
export function type(el: HTMLInputElement, text: string): void {
  el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/** A group that holds its color as an app does, and says each change. */
export function group(
  value: string,
  parts: ComponentChildren[],
  more: { alpha?: boolean; name?: string } = {},
) {
  const said: string[] = [];
  let now = value;
  const show = (): void =>
    draw(ui.ColorGroup, {
      label: 'Accent',
      value: now,
      onChange: (next: string) => {
        said.push(next);
        now = next;
        show();
      },
      children: parts,
      ...more,
    });
  show();
  return said;
}
/** A part to put into a group. */
export function part<P extends object>(
  component: FunctionComponent<P>,
  props: NoInfer<P>,
): ComponentChildren {
  return jsx(component, { ...props, key: String(Math.random()) });
}

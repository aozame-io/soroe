/** What the tests of the drawn viewer share: the viewer on a small model, and its parts by name. */
import { setupDom, waitFor } from '../../../tests/dom';
import { all, draw, named } from '../../../tests/stage';
import type { ModelViewerProps } from '../src/modelViewer';
import { fakeEngine } from './fakeEngine';

setupDom();
export const { ModelStyles, ModelViewer, modelFiles } = await import('../src/index');

export const OBJ = new TextEncoder().encode('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n');

/** Draws a viewer and waits until the model is there, or is said not to be. */
export async function show(props: Partial<ModelViewerProps> = {}): Promise<void> {
  draw(ModelViewer, { src: OBJ, label: 'A chair', engine: fakeEngine().engine, ...props });
  await waitFor(() => box().getAttribute('aria-busy') === null);
}

export const box = (): HTMLElement => all('[role="application"]')[0] ?? document.body;
export const views = (): HTMLSelectElement => named('View') as HTMLSelectElement;
export const press = (name: string): void => {
  named(name).click();
};
export const key = (name: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    cancelable: true,
    ...more,
  });
  box().dispatchEvent(event);
  return event;
};
/** What a screen reader is told after a turn. */
export const said = (): string => all('[role="status"]').at(-1)?.textContent ?? '';

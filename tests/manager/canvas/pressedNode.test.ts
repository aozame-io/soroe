/** A node of an addon is drawn again under the pointer: the press that began on the old one still ends in a click. */
import { beforeAll, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as View from '../../../src/ui/manager/canvas/view';
import { jsx, render } from '../../../vendor/preact';
import { setupDom, waitFor } from '../../support/dom';

setupDom('');

let view: typeof View;
beforeAll(async () => {
  view = await import('../../../src/ui/manager/canvas/view');
});

const button = (name: string, log: string[]): HTMLButtonElement => {
  const el = document.createElement('button');
  el.textContent = name;
  el.addEventListener('click', () => {
    log.push(name);
  });
  return el;
};
const pointer = (type: string, target: EventTarget): void => {
  target.dispatchEvent(new Event(type, { bubbles: true }));
};

test('should keep a node that is being pressed until the press ends', async () => {
  const log: string[] = [];
  const root = document.createElement('div');
  document.body.append(root);
  const draw = (name: string): void => render(jsx(view.Dom, { node: button(name, log) }), root);
  draw('first');
  const first = root.querySelector('button');

  pointer('pointerdown', first ?? root);
  draw('second');
  expect(root.querySelector('button')).toBe(first);
  pointer('pointerup', first ?? root);
  first?.click();
  expect(log).toEqual(['first']);

  await waitFor(() => root.textContent === 'second');
  render(null, root);
  root.remove();
});

test('should swap at once a node that is not being pressed', () => {
  const root = document.createElement('div');
  const other = document.createElement('p');
  document.body.append(root, other);
  const draw = (name: string): void => render(jsx(view.Dom, { node: button(name, []) }), root);
  draw('first');
  pointer('pointerdown', other);
  draw('second');
  expect(root.textContent).toBe('second');
  pointer('pointerup', other);
  render(null, root);
  root.remove();
  other.remove();
});

const menu = (name: string, open: boolean): HTMLDetailsElement => {
  const el = document.createElement('details');
  el.innerHTML = `<summary>${name}</summary>`;
  el.open = open;
  return el;
};

test.each([
  ['opens', false],
  ['closes', true],
])('a menu that the press %s is so in the new node, too', async (_, wasOpen) => {
  const root = document.createElement('div');
  document.body.append(root);
  // An addon makes it anew as it was when it drew, before the click
  const draw = (name: string): void => render(jsx(view.Dom, { node: menu(name, wasOpen) }), root);
  draw('first');
  const first = root.querySelector('details');
  const summary = root.querySelector('summary');
  if (first === null || summary === null) throw new Error('no menu');
  pointer('pointerdown', summary);
  summary.focus();
  draw('second');
  pointer('pointerup', summary);
  first.open = !wasOpen;

  await waitFor(() => root.textContent === 'second');
  expect(root.querySelector('details')?.open).toBe(!wasOpen);
  // The keys go on from there
  expect(document.activeElement).toBe(root.querySelector('summary'));
  render(null, root);
  root.remove();
});

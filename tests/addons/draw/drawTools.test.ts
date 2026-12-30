/** The tools of the draw addon and its layer over the page (happy-dom). e2e/addonDraw.spec.ts has the rest. */
import { expect, test } from 'bun:test';

import { ACT, CAN, PEN } from '../../../src/ui/addons/draw/shared';
import { flush, waitFor } from '../../support/dom';
import {
  all,
  currentStory,
  drag,
  field,
  forget,
  happens,
  host,
  only,
  paths,
  point,
  press,
  sent,
  shapes,
  take,
  tell,
} from '../../support/drawPreview';

test('the pen draws where it went, and says that it can be undone', () => {
  drag([
    [0, 0],
    [10, 0],
    [10.5, 0],
    [20, 10],
  ]);
  expect(paths()).toEqual(['M0.0 0.0Q10.0 0.0 15.0 5.0L20.0 10.0']);
  expect(sent.at(-1)).toEqual([CAN, { undo: true, redo: false, clear: true }]);
});

test('undo, redo and erasing everything', () => {
  drag([[1, 1]]);
  drag([[50, 50]]);
  press('z', { ctrlKey: true });
  expect(shapes()).toHaveLength(1);
  press('y', { ctrlKey: true });
  expect(shapes()).toHaveLength(2);
  tell(ACT, 'clear');
  expect(shapes()).toHaveLength(0);
  tell(ACT, 'undo');
  expect(shapes()).toHaveLength(2);
  tell(ACT, 'undo');
  tell(ACT, 'undo');
  forget();
  tell(ACT, 'clear');
  expect(sent).toEqual([]); // there is nothing to erase
  tell(ACT, 'redo');
  expect(shapes()).toHaveLength(1);
});

test('a box is dragged, or goes from click to click', () => {
  take('rectangle');
  drag(
    [
      [0, 0],
      [30, 10],
    ],
    { shiftKey: true },
  );
  expect(paths()).toEqual(['M0.0 0.0L30.0 0.0L30.0 30.0L0.0 30.0Z']);
  drag([[5, 5]]);
  point('pointermove', { x: 9, y: 40 });
  expect(sent.filter(([name]) => name === CAN)).toHaveLength(2); // the pen, and the first box
  drag([[9, 45]]);
  expect(paths().at(-1)).toBe('M5.0 5.0L9.0 5.0L9.0 45.0L5.0 45.0Z');
  expect(shapes()).toHaveLength(2);
});

test('the eraser takes what it goes over in one step, also between two events', () => {
  take('line');
  drag([
    [100, 0],
    [100, 100],
  ]);
  drag([
    [200, 0],
    [200, 100],
  ]);
  drag([
    [300, 0],
    [300, 100],
  ]);
  take('eraser');
  point('pointermove', { x: 10, y: 50 });
  expect(all('[data-cross] circle')).toHaveLength(2);
  drag([
    [50, 50],
    [250, 50],
  ]);
  expect(shapes()).toHaveLength(1);
  drag([[600, 600]]); // nothing there, nothing to undo
  tell(ACT, 'undo');
  expect(shapes()).toHaveLength(3);
  // Given up on the way: they come back
  point('pointerdown', { x: 100, y: 50 });
  expect(shapes()).toHaveLength(2);
  press('Escape');
  expect(shapes()).toHaveLength(3);
  document.documentElement.dispatchEvent(new PointerEvent('pointerleave'));
  expect(all('[data-cross]')).toHaveLength(0);
});

test('a text is written on the page, and Enter ends it', () => {
  take('text', { color: '#ffffff' });
  drag([[40, 30]]);
  const el = field();
  expect(el.style.left).toBe('40px');
  el.value = 'Hello';
  el.dispatchEvent(new Event('input'));
  // The Enter that takes a word of an input method is not the end
  press('Enter', { isComposing: true }, el);
  press('Enter', { shiftKey: true }, el);
  expect(all('textarea')).toHaveLength(1);
  expect(press('Enter', {}, el).defaultPrevented).toBe(true);
  expect(all('textarea')).toHaveLength(0);
  expect(shapes().map((x) => x.textContent)).toEqual(['Hello']);
  expect(sent.at(-1)).toEqual([CAN, { undo: true, redo: false, clear: true }]);
});

test('Escape drops a text, an empty one leaves nothing, a click elsewhere keeps it', () => {
  take('text');
  drag([[40, 30]]);
  field().value = 'dropped';
  press('Escape', {}, field());
  drag([[40, 30]]);
  field().dispatchEvent(new FocusEvent('blur'));
  expect(shapes()).toHaveLength(0);
  drag([[40, 30]]);
  field().value = 'kept';
  drag([[300, 300]]);
  expect(shapes().map((x) => x.textContent)).toEqual(['kept']);
  expect(all('textarea')).toHaveLength(0);
});

test('the field gets its own clicks and keys', () => {
  take('text');
  drag([[40, 30]]);
  expect(point('pointerdown', { x: 41, y: 31 }, field()).defaultPrevented).toBe(false);
  press('a', {}, field());
  expect(all('textarea')).toHaveLength(1);
});

test('the laser pointer has a tail that fades, and leaves no drawing', async () => {
  take('laser');
  point('pointermove', { x: 10, y: 10 });
  point('pointermove', { x: 10.2, y: 10 });
  point('pointermove', { x: 40, y: 10 });
  expect(only('[data-laser] circle').getAttribute('transform')).toBe('translate(40 10)');
  await waitFor(() => all('[data-laser] line').length > 0);
  await waitFor(() => all('[data-laser] line').length === 0);
  expect(all('[data-laser] circle')).toHaveLength(1);
  document.documentElement.dispatchEvent(new PointerEvent('pointerleave'));
  expect(all('[data-laser]')).toHaveLength(0);
  expect(shapes()).toHaveLength(0);
});

test('the tail of the laser is thinner and fainter the older it is, and a hand held still grows none', async () => {
  take('laser');
  const number = (line: Element, name: string): number => Number(line.getAttribute(name));
  point('pointermove', { x: 10, y: 10 });
  point('pointermove', { x: 10.4, y: 10.4 });
  await Bun.sleep(40);
  // Less than a pixel apart: the dot follows, and there is nothing to draw between the two
  expect(only('[data-laser] circle').getAttribute('transform')).toBe('translate(10.4 10.4)');
  expect(all('[data-laser] line')).toHaveLength(0);

  point('pointermove', { x: 30, y: 10 });
  await Bun.sleep(60);
  point('pointermove', { x: 60, y: 10 });
  await waitFor(() => all('[data-laser] line').length === 2);
  const [older, newer] = all('[data-laser] line');
  if (older === undefined || newer === undefined) throw new Error('no tail');
  expect([number(older, 'x1'), number(older, 'x2')]).toEqual([10, 30]);
  expect([number(newer, 'x1'), number(newer, 'x2')]).toEqual([30, 60]);
  const size = number(only('[data-laser] circle'), 'r');
  ['stroke-width', 'stroke-opacity'].forEach((name) => {
    expect(number(older, name)).toBeGreaterThan(0);
    expect(number(older, name)).toBeLessThan(number(newer, name));
  });
  // Never wider than the dot, never as strong as the dot
  expect(number(newer, 'stroke-width')).toBeLessThanOrEqual(size * 2);
  expect(number(newer, 'stroke-width')).toBeGreaterThan(size);
  expect(number(newer, 'stroke-opacity')).toBeLessThan(1);
  document.documentElement.dispatchEvent(new PointerEvent('pointerleave'));
  expect(all('[data-laser]')).toHaveLength(0);
});

test('a shape goes along with its element, and hides with it', async () => {
  const save = document.querySelector<HTMLElement>('#save');
  if (save === null) throw new Error('no button');
  const box = { left: 0, top: 0, width: 100, height: 20 };
  save.getBoundingClientRect = () => box as DOMRect;
  take('ellipse');
  drag([
    [0, 0],
    [100, 20],
  ]);
  const [shape] = shapes() as HTMLElement[];
  expect(shape?.style.transform).toBe('translate(0.0px, 0.0px)');
  // Twice as wide, so its middle is further right
  Object.assign(box, { left: 30, top: 40, width: 200 });
  globalThis.dispatchEvent(new Event('resize'));
  await waitFor(() => shape?.style.transform === 'translate(80.0px, 40.0px)');
  // The eraser finds it at its new place
  take('eraser');
  drag([[80, 50]]);
  expect(shapes()).toHaveLength(0);
  tell(ACT, 'undo');
  save.checkVisibility = () => false;
  globalThis.dispatchEvent(new Event('scroll'));
  await waitFor(() => (shapes()[0] as HTMLElement).style.display === 'none');
  Reflect.deleteProperty(save, 'checkVisibility');
  Reflect.deleteProperty(save, 'getBoundingClientRect');
});

test('each story and docs page has its own drawing, which comes back', async () => {
  drag([[1, 1]]);
  happens('cleanup', { viewMode: 'story' });
  expect(host()).toBeNull();
  happens('docs', { id: 'parts--docs' });
  expect(shapes()).toHaveLength(0);
  expect(sent.at(-1)).toEqual([CAN, { undo: false, redo: false, clear: false }]);
  // The stories on a docs page are not a page of their own
  happens('rendered', { id: 'x--y', viewMode: 'docs' });
  happens('cleanup', { viewMode: 'docs' });
  drag([[2, 2]]);
  drag([[3, 3]]);
  happens('rendered', { id: currentStory(), viewMode: 'story' });
  expect(shapes()).toHaveLength(1);
  happens('rendered', { id: currentStory(), viewMode: 'story' }); // drawn again
  happens('docs', { id: 'parts--docs' });
  expect(shapes()).toHaveLength(2);
  tell(PEN);
  expect(host()).toBeNull();
  await flush();
  take('pen');
  expect(shapes()).toHaveLength(2);
});

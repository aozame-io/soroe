/** The draw addon on a page of the catalog's own (the grid, a comparison): one part of the page is drawn on (happy-dom). */
import { afterEach, expect, test } from 'bun:test';

import { type Hands, takeHands } from '../../../packages/ui/draw/hands';
import { createLayer } from '../../../packages/ui/draw/layer';
import { historyKey } from '../../../packages/ui/draw/pen';
import { setupDom } from '../../dom';

setupDom('<button id="tool">Dark mode</button><input id="field" /><div id="part"></div>');

const calls: string[] = [];
const hands: Hands = {
  down: () => void calls.push('down'),
  move: () => void calls.push('move'),
  up: () => void calls.push('up'),
  busy: () => false,
  leave: () => undefined,
  cancel: () => false,
  close: () => void calls.push('close'),
  act: (act) => void calls.push(act),
};
const el = (id: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(`#${id}`);
  if (found === null) throw new Error(`no #${id}`);
  return found;
};
const pointer = (target: Element, type: string): PointerEvent => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    button: 0,
  });
  target.dispatchEvent(event);
  return event;
};
const key = (target: Element, init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
};

let release: (() => void) | undefined;
function start(): { glass: HTMLElement; layer: ReturnType<typeof createLayer> } {
  const layer = createLayer(el('part'));
  layer.show();
  layer.glass.hidden = false;
  release = takeHands({
    glass: layer.glass,
    field: () => undefined,
    hands,
    cross: { show: () => undefined, hide: () => undefined },
    historyKey,
    reach: 'part',
  });
  return { glass: layer.glass, layer };
}
afterEach(() => {
  release?.();
  document.querySelector('[data-soroe-draw]')?.remove();
  calls.length = 0;
});

test('the layer is beside the part it covers, not in the top layer, and its glass has the size of the part', () => {
  const part = el('part');
  part.getBoundingClientRect = () => new DOMRect(280, 80, 600, 400);
  const { glass, layer } = start();
  const host = document.querySelector<HTMLElement>('[data-soroe-draw]');
  expect(host?.parentElement).toBe(part.parentElement);
  expect(host?.dataset['within']).toBe('');
  expect(host?.popover ?? null).toBeNull();
  layer.draw([]);
  expect([glass.style.inset, glass.style.width, glass.style.height]).toEqual([
    '80px auto auto 280px',
    '600px',
    '400px',
  ]);
});

test('the glass takes the pointer; a button of the catalog beside it still gets its click', () => {
  const { glass } = start();
  const seen: string[] = [];
  el('tool').addEventListener('pointerdown', () => void seen.push('tool'));
  expect(pointer(el('tool'), 'pointerdown').defaultPrevented).toBe(false);
  expect([seen, calls]).toEqual([['tool'], []]);
  expect(pointer(glass, 'pointerdown').defaultPrevented).toBe(true);
  expect(calls).toEqual(['down']);
});

test("the keys are the catalog's, but Escape, which closes when nothing is being drawn", () => {
  start();
  for (const init of [
    { key: 'ArrowLeft' },
    { key: 'Enter' },
    { key: ' ' },
    { key: 'z', ctrlKey: true },
  ])
    expect(key(document.body, init).defaultPrevented).toBe(false);
  expect(calls).toEqual([]);
  // Escape in a field of the catalog is that field's
  expect(key(el('field'), { key: 'Escape' }).defaultPrevented).toBe(false);
  expect(key(document.body, { key: 'Escape' }).defaultPrevented).toBe(true);
  expect(calls).toEqual(['close']);
});

test('the wheel scrolls what lies under the glass', () => {
  const { glass } = start();
  const by: ScrollToOptions[] = [];
  const page = document.createElement('div');
  page.style.overflowY = 'auto';
  Object.defineProperty(page, 'scrollHeight', { value: 900 });
  page.scrollBy = (o?: ScrollToOptions | number) => void by.push(o as ScrollToOptions);
  document.body.append(page);
  document.elementsFromPoint = () => [page];
  glass.dispatchEvent(new WheelEvent('wheel', { deltaY: 40, bubbles: true }));
  expect(by).toEqual([{ left: 0, top: 40, behavior: 'instant' }]);
  page.remove();
});

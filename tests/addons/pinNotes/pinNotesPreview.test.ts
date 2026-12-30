/** The pin notes addon in the preview: pointing at an element, and the pins (happy-dom). */
import { beforeEach, expect, test } from 'bun:test';

import type { PreviewApi } from '../../../src/previewApi';
import { find, nameOf, selectorOf, textOf } from '../../../src/ui/addons/pinNotes/selector';
import { PICK, PICKED, READY, SHOW, type Target } from '../../../src/ui/addons/pinNotes/shared';
import { setupDom, waitFor } from '../../support/dom';

setupDom(
  '<div id="storybook-root"><button id="save" class="btn primary big wide">\n Save  it </button><p>Text</p></div>',
);

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
let sent: unknown[][] = [];
let rendered: Listener | undefined;
let cleanup: Listener | undefined;

const { default: addon } = await import('../../../src/ui/addons/pinNotes/preview');
addon.setup?.({
  on: (event: string, fn: Listener) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  onStoryRendered: (fn: Listener) => {
    rendered = fn;
  },
  onStoryCleanup: (fn: Listener) => {
    cleanup = fn;
  },
} as unknown as PreviewApi);

const tell = (event: string, value: unknown): void => listeners[event]?.(value);
const element = (selector: string): Element => {
  const el = document.querySelector(selector);
  if (el === null) throw new Error(`no ${selector}`);
  return el;
};
const picking = (): boolean => document.head.textContent.includes('crosshair');
const pins = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-soroe-pins] > div'),
];
const press = (el: Element, key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  el.dispatchEvent(event);
  return event;
};
const click = (at: Element): MouseEvent => {
  document.elementFromPoint = () => at;
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  at.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  cleanup?.();
  sent = [];
});

test('a click picks the element and does not reach the story', async () => {
  let pressed = 0;
  const save = element('#save');
  save.addEventListener('click', () => {
    pressed += 1;
  });
  tell(PICK, true);
  await waitFor(picking);
  document.elementFromPoint = () => save;
  save.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }));
  await waitFor(() => document.documentElement.textContent.includes('Esc cancels'));
  // Next to the story: still pointing
  click(document.body);
  expect(sent).toEqual([]);
  expect(click(save).defaultPrevented).toBe(true);
  expect(pressed).toBe(0);
  const target: Target = {
    selector: '#save',
    name: 'button#save.btn.primary.big',
    text: 'Save it',
    width: innerWidth,
    height: innerHeight,
  };
  expect(sent).toEqual([[PICKED, target]]);
  expect(picking()).toBe(false);
  click(save);
  expect(pressed).toBe(1);
});

test('Enter picks the focused element, and Escape gives up', async () => {
  tell(PICK, true);
  await waitFor(picking);
  expect(press(document.body, 'Enter').defaultPrevented).toBe(false);
  expect(press(element('#save'), 'a').defaultPrevented).toBe(false);
  press(element('#save'), 'Enter');
  expect(sent).toMatchObject([[PICKED, { selector: '#save' }]]);
  tell(PICK, true);
  await waitFor(picking);
  press(element('#save'), 'Escape');
  expect(sent[1]).toEqual([PICKED, undefined]);
  expect(picking()).toBe(false);
});

test('called off by the button, or by another story, nothing is picked', async () => {
  tell(PICK, true);
  tell(PICK, false);
  await Bun.sleep(5);
  expect(picking()).toBe(false);
  tell(PICK, true);
  await waitFor(picking);
  cleanup?.();
  expect(picking()).toBe(false);
  expect(sent).toEqual([]);
});

test('pins are shown for the story on screen, and hidden where the element is gone', async () => {
  rendered?.({ id: 'a--b', viewMode: 'docs' });
  expect(sent).toEqual([]);
  rendered?.({ id: 'a--b', viewMode: 'story' });
  expect(sent).toEqual([[READY, 'a--b']]);
  tell(SHOW, [
    { number: 1, selector: '#save' },
    { number: 2, selector: '#gone' },
    { number: 3, selector: ')(' },
  ]);
  await waitFor(() => pins().length === 3);
  expect(pins().map((p) => [p.textContent, p.style.display])).toEqual([
    ['1', 'grid'],
    ['2', 'none'],
    ['3', 'none'],
  ]);
  // The element comes later
  const late = document.createElement('i');
  late.id = 'gone';
  element('#storybook-root').append(late);
  await waitFor(() => pins()[1]?.style.display === 'grid');
  late.remove();
  tell(SHOW, []);
  expect(pins()).toEqual([]);
  // The story changed while the pins were loading
  tell(SHOW, [{ number: 1, selector: '#save' }]);
  cleanup?.();
  await Bun.sleep(5);
  expect(pins()).toEqual([]);
});

test('names and texts say which element it is', () => {
  expect(nameOf(element('p'))).toBe('p');
  expect(selectorOf(element('p'))).toBe('#storybook-root > p');
  const el = document.createElement('img');
  el.alt = `A ${'long '.repeat(20)}text`;
  el.id = 'radix-7';
  expect(nameOf(el)).toBe('img'); // a counted id is another one next time
  expect(textOf(el)).toHaveLength(61);
  expect(find('#nothing >>> p')).toBeUndefined();
});

test('a pin sits on the top right corner of its element, inside the window, and lets clicks through', async () => {
  rendered?.({ id: 'a--b', viewMode: 'story' });
  const save = element('#save');
  const put = (x: number, y: number): void => {
    save.getBoundingClientRect = () => new DOMRect(x, y, 60, 20);
  };
  put(40, 30);
  tell(SHOW, [{ number: 1, selector: '#save' }]);
  await waitFor(() => pins().length === 1);
  // 20px wide, its middle on the corner at (100, 30)
  expect(pins()[0]?.style).toMatchObject({
    position: 'absolute',
    width: '20px',
    height: '20px',
    left: '90px',
    top: '20px',
  });
  const layer = element('[data-soroe-pins]') as HTMLElement;
  expect(layer.ariaHidden).toBe('true');
  expect(layer.style).toMatchObject({ position: 'fixed', pointerEvents: 'none' });

  // On the top right corner of the window, half of it would be outside
  put(innerWidth - 60, 4);
  globalThis.dispatchEvent(new Event('resize'));
  await waitFor(() => pins()[0]?.style.top === '0px');
  expect(pins()[0]?.style.left).toBe(`${String(innerWidth - 20)}px`);
  // At the left edge, with the element itself outside
  put(-65, 300);
  globalThis.dispatchEvent(new Event('resize'));
  await waitFor(() => pins()[0]?.style.top === '290px');
  expect(pins()[0]?.style.left).toBe('0px');

  // Once they are taken away, they no longer follow the story
  tell(SHOW, []);
  expect(document.querySelector('[data-soroe-pins]')).toBeNull();
});

test('two notes on one element show two pins, side by side', async () => {
  rendered?.({ id: 'a--b', viewMode: 'story' });
  const save = element('#save');
  save.getBoundingClientRect = () => new DOMRect(40, 30, 60, 20);
  element('p').getBoundingClientRect = () => new DOMRect(40, 80, 60, 20);
  tell(SHOW, [
    { number: 1, selector: '#save' },
    { number: 2, selector: selectorOf(element('p')) },
    { number: 3, selector: '#save' },
  ]);
  await waitFor(() => pins().length === 3 && pins()[2]?.style.left !== '');
  const left = (i: number): number => Number.parseFloat(pins()[i]?.style.left ?? '');
  // The first of an element is on its corner; the next one is beside it, enough to read both numbers
  expect(left(0)).toBe(90);
  expect(left(1)).toBe(90);
  expect(left(0) - left(2)).toBeGreaterThanOrEqual(14);
  expect(left(0) - left(2)).toBeLessThanOrEqual(20);
  expect(pins().map((p) => p.style.top)).toEqual(['20px', '70px', '20px']);
  tell(SHOW, []);
});

/** The menu of a highlight, how the boxes are placed on a scrolled page, and what is left afterwards (happy-dom). */
import { afterEach, beforeAll, beforeEach, expect, test } from 'bun:test';

import { HIGHLIGHT, RESET_HIGHLIGHT, SCROLL_INTO_VIEW } from '../../src/highlightApi';
import { connectBridge, dispatch } from '../../src/story/run/hub';
import {
  type Box,
  isTargeted,
  mapBoxes,
  normalizeOptions,
} from '../../src/ui/preview/highlight/highlightBoxes';
import { MENU_ID, renderMenu } from '../../src/ui/preview/highlight/highlightMenu';
import { installHighlights } from '../../src/ui/preview/highlight/highlights';
import { setupDom } from '../support/dom';

setupDom('<div id="storybook-root"><button id="a">A</button><button id="b">B</button></div>');

/** Which elements are in the top layer, in the order they came there. */
let topLayer: Element[] = [];
const scroll = { x: 7, y: 40 };
beforeAll(() => {
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      topLayer.push(this);
    },
    hidePopover(this: HTMLElement) {
      topLayer = topLayer.filter((el) => el !== this);
    },
  });
  const matches: unknown = Reflect.get(Element.prototype, 'matches');
  if (typeof matches !== 'function') throw new Error('no matches()');
  Object.assign(Element.prototype, {
    matches(this: Element, selector: string): unknown {
      return selector === ':popover-open'
        ? topLayer.includes(this)
        : Reflect.apply(matches, this, [selector]);
    },
  });
  (
    [
      ['scrollX', scroll.x],
      ['scrollY', scroll.y],
    ] as const
  ).forEach(([name, value]) => {
    Object.defineProperty(globalThis, name, { configurable: true, value });
  });
  connectBridge({
    post: () => undefined,
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [],
    storyUrl: (id) => id,
  });
});

const byId = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`#${id}`);
  if (el === null) throw new Error(`no #${id}`);
  return el;
};
function boxOf(element: Element, more: Partial<Box> = {}): Box {
  const highlight = normalizeOptions({ id: 'x', selectors: ['button'], menu: [] });
  if (highlight === undefined) throw new Error('bad options');
  return { ...highlight, element, fixed: false, top: 0, left: 0, width: 40, height: 40, ...more };
}

test('boxes are in page coordinates, those of fixed elements in the window’s; big ones first', () => {
  const [a, b] = [byId('a'), byId('b')];
  a.getBoundingClientRect = () => new DOMRect(10, 20, 30, 30);
  b.getBoundingClientRect = () => new DOMRect(1, 2, 50, 50);
  b.style.position = 'fixed';
  const highlight = boxOf(a);
  const boxes = mapBoxes(new Map([a, b].map((el) => [el, highlight])));
  expect(boxes.map(({ element, fixed, left, top }) => [element.id, fixed, left, top])).toEqual([
    ['b', true, 1, 2],
    ['a', false, 17, 60],
  ]);
  const [fixed, inPage] = boxes;
  if (fixed === undefined || inPage === undefined) throw new Error('two boxes expected');
  // A page point, as events give it: (1, 2) in the window is (8, 42) on the page
  expect(isTargeted(fixed, { x: 8, y: 42 })).toBe(true);
  expect(isTargeted(fixed, { x: 7, y: 42 })).toBe(false);
  expect(isTargeted(fixed, { x: 8, y: 41 })).toBe(false);
  expect(isTargeted(inPage, { x: 17, y: 60 })).toBe(true);
  expect(isTargeted(inPage, { x: 47, y: 90 })).toBe(true);
  expect(isTargeted(inPage, { x: 47, y: 91 })).toBe(false);
  b.removeAttribute('style');
});

test('the menu: titles, icons and descriptions, where it was clicked, and on top', () => {
  const root = document.createElement('div');
  document.body.append(root);
  const actions = { select: () => undefined, focus: () => undefined, click: () => undefined };
  const box = boxOf(byId('a'), {
    menu: [
      [
        { id: '1', title: 'Plain' },
        { id: '2', title: 'Told', description: 'More', iconLeft: 'info' },
        { id: '3', title: 'Go', clickable: true, iconRight: 'shareAlt' },
      ],
    ],
  });
  const point = { x: 100, y: 200 };
  renderMenu(root, { point, targets: [box], selected: undefined }, actions);
  const menu = byId(MENU_ID);
  const place = (): string[] => [menu.style.position, menu.style.left, menu.style.top];
  expect(place()).toEqual(['absolute', '100px', '200px']);
  expect(menu.getAttribute('aria-label')).toContain('<button id="a"');
  const items = [...menu.querySelectorAll('.menu-item')];
  expect(items.map((i) => [i.tagName, i.querySelectorAll('svg path').length])).toEqual([
    ['DIV', 0],
    ['DIV', 1],
    ['BUTTON', 1],
  ]);
  // The title is only heavier when there is something below it
  expect(items.map((i) => i.querySelector('strong')?.textContent)).toEqual([
    undefined,
    'Told',
    undefined,
  ]);
  expect(topLayer).toEqual([menu]);

  // Drawn again, it goes above what was opened after it
  topLayer.push(root);
  renderMenu(root, { point, targets: [{ ...box, fixed: true }], selected: undefined }, actions);
  expect(place()).toEqual(['fixed', '93px', '160px']);
  expect(topLayer).toEqual([root, menu]);

  // Several elements: a list first, and without items no empty group
  const plain = { ...box, menu: [] };
  renderMenu(root, { point, targets: [box, box], selected: undefined }, actions);
  expect(menu.querySelector('.menu-list')).toBeNull();
  renderMenu(root, { point, targets: [plain], selected: undefined }, actions);
  expect(menu.querySelector('.menu-list')).toBeNull();

  renderMenu(root, undefined, actions);
  expect(menu.style.display).toBe('none');
  expect(topLayer).toEqual([root]);
  topLayer = [];
  root.remove();
});

let stop: () => void = () => undefined;
beforeEach(() => {
  stop = installHighlights();
});
afterEach(() => {
  stop();
});
const drawn = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('div[data-highlight-id]'),
];
const frames = async (): Promise<void> => {
  await Bun.sleep(40);
};

test('boxes follow scrolling and what is drawn deep in the story', async () => {
  dispatch(HIGHLIGHT, [{ id: 'x', selectors: ['#a, .deep'] }]);
  const [box] = drawn();
  expect(box?.style.getPropertyValue('top')).toBe('60px');
  byId('a').getBoundingClientRect = () => new DOMRect(10, 120, 30, 30);
  document.dispatchEvent(new Event('scroll'));
  await frames();
  expect(box?.style.getPropertyValue('top')).toBe('160px');

  const inner = document.createElement('div');
  byId('storybook-root').append(inner);
  await frames();
  inner.innerHTML = '<i class="deep"></i>';
  await frames();
  expect(drawn()).toHaveLength(2);
  inner.remove();
});

test('only a box with a menu has a hand under the pointer, and it is below the menu', () => {
  dispatch(HIGHLIGHT, [{ id: 'menu', selectors: ['#a'], menu: [{ id: '1', title: 'One' }] }]);
  dispatch(HIGHLIGHT, [{ id: 'none', selectors: ['#b'] }]);
  const cursor = (id: string): string | undefined =>
    drawn()
      .find((el) => el.dataset['highlightId'] === id)
      ?.style.getPropertyValue('cursor');
  document.dispatchEvent(new MouseEvent('mousemove', { clientX: 15, clientY: 125 }));
  expect([cursor('menu'), cursor('none')]).toEqual(['pointer', 'default']);
  document.dispatchEvent(new MouseEvent('mousemove', { clientX: 900, clientY: 700 }));
  expect(cursor('menu')).toBe('default');
  const above = Number(drawn()[0]?.style.getPropertyValue('z-index'));
  document.body.dispatchEvent(
    new MouseEvent('click', { bubbles: true, clientX: 15, clientY: 125 }),
  );
  expect(byId(MENU_ID).style.display).toBe('block');
  expect(above).toBeLessThan(2_147_483_647);
  dispatch(RESET_HIGHLIGHT, []);
});

test('Escape that closes the menu does not reach the story', () => {
  dispatch(HIGHLIGHT, [{ id: 'menu', selectors: ['#a'], menu: [{ id: '1', title: 'One' }] }]);
  document.body.dispatchEvent(
    new MouseEvent('click', { bubbles: true, clientX: 15, clientY: 125 }),
  );
  const press = (): KeyboardEvent => {
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.dispatchEvent(e);
    return e;
  };
  expect(press().defaultPrevented).toBe(true);
  expect(press().defaultPrevented).toBe(false);
});

test('scrolling to something that is not there takes the outline of the last one away', () => {
  Element.prototype.scrollIntoView = () => undefined;
  dispatch(SCROLL_INTO_VIEW, ['#a']);
  expect(drawn()).toHaveLength(1);
  dispatch(SCROLL_INTO_VIEW, ['#nothing']);
  expect(drawn()).toHaveLength(0);
});

test('stopped, it leaves nothing on the page', () => {
  dispatch(HIGHLIGHT, [{ id: 'x', selectors: ['#a'], keyframes: '@keyframes k {}' }]);
  stop();
  expect(document.querySelector('#storybook-highlights-root')).toBeNull();
  expect(document.querySelector('style[data-highlight]')).toBeNull();
});

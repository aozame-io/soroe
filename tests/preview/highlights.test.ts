/** The highlight feature in the canvas (`@soroe/soroe/highlight` events) and the vision simulator. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';

import {
  HIGHLIGHT,
  HIGHLIGHT_MENU_CLICK,
  REMOVE_HIGHLIGHT,
  RESET_HIGHLIGHT,
  SCROLL_INTO_VIEW,
} from '../../src/highlightApi';
import type { StoryContext } from '../../src/shared/types';
import { cleanupRendered, connectBridge, dispatch, storyRendered } from '../../src/story/run/hub';
import {
  cssName,
  isTargeted,
  mapElements,
  menuFor,
  normalizeOptions,
} from '../../src/ui/preview/highlight/highlightBoxes';
import { installHighlights } from '../../src/ui/preview/highlight/highlights';
import { applyVision } from '../../src/ui/preview/vision';
import { setupDom } from '../support/dom';

setupDom(
  '<div id="storybook-root"><button class="a">A</button><button class="b" id="b">B</button><p class="a">P</p></div><div class="portal a">portal</div><div class="soroe-error a">own</div>',
);

const posted: [string, unknown[]][] = [];
let stop: () => void = () => undefined;
const frame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
const boxes = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('#storybook-highlights-root > div[data-highlight-id]'),
];
const menu = (): HTMLElement | null => document.querySelector('#storybook-highlights-menu');

beforeAll(() => {
  connectBridge({
    post: (event, args) => {
      posted.push([event, args]);
    },
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [],
    storyUrl: (id) => id,
  });
  stop = installHighlights();
});
afterAll(() => {
  stop();
});
afterEach(() => {
  dispatch(RESET_HIGHLIGHT, []);
});

describe('highlight options', () => {
  test('defaults and menu shapes follow Storybook', () => {
    expect(normalizeOptions({ selectors: ['a'] })).toBeUndefined();
    expect(normalizeOptions(null)).toBeUndefined();
    expect(normalizeOptions({ id: 'x', selectors: ['a', 1] })).toMatchObject({
      id: 'x',
      priority: 0,
      selectors: ['a'],
      styles: { outline: '2px dashed #029cfd' },
      menu: undefined,
    });
    const item = { id: 'i', title: 'T' };
    expect(normalizeOptions({ id: 'x', selectors: [], menu: [item] })?.menu).toEqual([[item]]);
    expect(normalizeOptions({ id: 'x', selectors: [], menu: [[item]] })?.menu).toEqual([[item]]);
    expect(
      normalizeOptions({ id: 'x', selectors: 'a', styles: { color: 'red', n: 1 } }),
    ).toMatchObject({
      selectors: [],
      styles: { color: 'red' },
    });
    expect(cssName('outlineWidth')).toBe('outline-width');
    expect(cssName('--my-var')).toBe('--my-var');
  });

  test('higher priority wins an element; own elements are never matched', () => {
    const low = normalizeOptions({ id: 'low', selectors: ['.a', '.b'] });
    const high = normalizeOptions({ id: 'high', priority: 2, selectors: ['button'] });
    if (low === undefined || high === undefined) throw new Error('bad options');
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const bad = normalizeOptions({ id: 'bad', selectors: ['[['] });
    if (bad === undefined) throw new Error('bad options');
    const map = mapElements([low, high, bad]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
    const ids = [...map].map(([el, h]) => [el.textContent, h.id, h.selectors]);
    // Like Storybook, an element remembers every selector that matched it.
    expect(ids).toContainEqual(['A', 'high', ['.a', 'button']]);
    expect(ids).toContainEqual(['P', 'low', ['.a']]);
    expect(ids).toContainEqual(['portal', 'low', ['.a']]);
    expect(ids.map((x) => x[0])).not.toContain('own');
  });

  test('menu items show for their selectors; small boxes get a touch area', () => {
    const box = {
      ...normalizeOptions({
        id: 'x',
        selectors: ['.a'],
        menu: [[{ id: '1', title: 'one', selectors: ['.b'] }], [{ id: '2', title: 'two' }]],
      }),
      element: document.body,
      fixed: false,
      top: 100,
      left: 100,
      width: 4,
      height: 4,
    };
    if (box.id === undefined) throw new Error('bad options');
    const typed = box as Parameters<typeof menuFor>[0];
    expect(menuFor(typed).map((g) => g.map((i) => i.id))).toEqual([['2']]);
    expect(isTargeted(typed, { x: 90, y: 90 })).toBe(true);
    expect(isTargeted(typed, { x: 80, y: 90 })).toBe(false);
    expect(isTargeted({ ...typed, fixed: true }, { x: 102, y: 102 })).toBe(true);
  });
});

describe('highlight events', () => {
  test('HIGHLIGHT draws boxes, REMOVE and RESET take them away', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    dispatch(HIGHLIGHT, [{ selectors: ['.a'] }]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
    dispatch(HIGHLIGHT, [
      {
        id: 'mine',
        selectors: ['.a'],
        styles: { outline: '3px solid red', backgroundColor: 'blue' },
        keyframes: '@keyframes k { from { opacity: 0 } }',
      },
    ]);
    expect(boxes()).toHaveLength(3);
    expect(boxes()[0]?.style.getPropertyValue('outline')).toContain('red');
    expect(boxes()[0]?.style.getPropertyValue('background-color')).toBe('blue');
    expect(boxes()[0]?.style.getPropertyValue('pointer-events')).toBe('none');
    expect(document.querySelector('style[data-highlight="keyframes"]')?.textContent).toContain(
      '@keyframes k',
    );
    dispatch(HIGHLIGHT, [{ id: 'other', selectors: ['.b'] }]);
    expect(boxes()).toHaveLength(4);
    dispatch(REMOVE_HIGHLIGHT, ['mine']);
    expect(boxes()).toHaveLength(1);
    expect(document.querySelector('style[data-highlight="keyframes"]')).toBeNull();
    dispatch(REMOVE_HIGHLIGHT, ['nope']);
    dispatch(HIGHLIGHT, [{ id: 'other', selectors: [] }]);
    expect(boxes()).toHaveLength(0);
    dispatch(HIGHLIGHT, [{ id: 'other', selectors: ['.b'] }]);
    dispatch(RESET_HIGHLIGHT, []);
    expect(boxes()).toHaveLength(0);
    // DOM changes in the story are followed.
    dispatch(HIGHLIGHT, [{ id: 'late', selectors: ['.late'] }]);
    document
      .querySelector('#storybook-root')
      ?.append(Object.assign(document.createElement('i'), { className: 'late' }));
    await frame();
    await frame();
    expect(boxes()).toHaveLength(1);
    dispatch(RESET_HIGHLIGHT, []);
  });

  test('a click opens the menu; clickable items send HIGHLIGHT_MENU_CLICK', () => {
    dispatch(HIGHLIGHT, [
      {
        id: 'menu',
        selectors: ['#b'],
        hoverStyles: { outlineWidth: '4px' },
        focusStyles: { backgroundColor: 'yellow' },
        menu: [
          [
            { id: 'info', title: 'Info', description: 'More', iconLeft: 'info' },
            { id: 'go', title: 'Go', clickable: true, iconRight: 'shareAlt' },
          ],
        ],
      },
    ]);
    const [box] = boxes();
    expect(box?.style.getPropertyValue('pointer-events')).toBe('auto');
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 1, clientY: 1 }));
    expect(box?.style.getPropertyValue('outline-width')).toBe('4px');
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 1, clientY: 1 }));
    expect(menu()?.style.display).toBe('block');
    expect(menu()?.querySelector('code')?.textContent).toContain('id="b"');
    expect(box?.style.getPropertyValue('background-color')).toBe('yellow');
    expect(menu()?.textContent).toContain('More');
    // Other highlights changing keep the open menu on its element.
    dispatch(HIGHLIGHT, [{ id: 'extra', selectors: ['p'] }]);
    expect(menu()?.style.display).toBe('block');
    dispatch(REMOVE_HIGHLIGHT, ['extra']);
    // Clicks inside the menu keep it open.
    menu()
      ?.querySelector('code')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(menu()?.style.display).toBe('block');
    const go = [...(menu()?.querySelectorAll('button') ?? [])].find((b) => b.textContent === 'Go');
    go?.click();
    expect(posted.at(-1)?.[0]).toBe(HIGHLIGHT_MENU_CLICK);
    expect(posted.at(-1)?.[1].slice(0, 2)).toEqual(['menu', 'go']);
    expect(posted.at(-1)?.[1][2]).toMatchObject({
      selectors: ['#b'],
      element: { localName: 'button' },
    });
    document.body.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 900, clientY: 700 }),
    );
    expect(menu()?.style.display).toBe('none');
    dispatch(RESET_HIGHLIGHT, []);
  });

  test('several elements under the click: pick one from the list, then go back', () => {
    dispatch(HIGHLIGHT, [
      { id: 'many', selectors: ['button'], menu: [[{ id: 'x', title: 'X', clickable: true }]] },
    ]);
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 1, clientY: 1 }));
    const items = menu()?.querySelectorAll('.element-list li.selectable') ?? [];
    expect(items).toHaveLength(2);
    items[0]?.dispatchEvent(new MouseEvent('mouseenter'));
    items[0]?.dispatchEvent(new MouseEvent('mouseleave'));
    items[0]?.querySelector('button')?.click();
    expect(menu()?.querySelectorAll('.element-list li.selected')).toHaveLength(1);
    expect(menu()?.querySelector('.menu-list')).not.toBeNull();
    menu()?.querySelector<HTMLElement>('.element-list li.selected button')?.click();
    expect(menu()?.querySelectorAll('.element-list li.selectable')).toHaveLength(2);
    dispatch(RESET_HIGHLIGHT, []);
    expect(menu()?.style.display).toBe('none');
  });

  test('SCROLL_INTO_VIEW scrolls and blinks the element', () => {
    let scrolled = '';
    Element.prototype.scrollIntoView = function scroll(this: Element) {
      scrolled = this.id;
    };
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    dispatch(SCROLL_INTO_VIEW, ['#missing']);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
    dispatch(SCROLL_INTO_VIEW, [42]);
    dispatch(SCROLL_INTO_VIEW, ['#b', { block: 'start' }]);
    expect(scrolled).toBe('b');
    expect(boxes()).toHaveLength(1);
    expect(boxes()[0]?.style.getPropertyValue('animation')).toContain('3s linear forwards');
    dispatch(RESET_HIGHLIGHT, []);
  });

  test('parameters.highlight.disable ignores highlights; another story clears them', async () => {
    dispatch(HIGHLIGHT, [{ id: 'kept', selectors: ['#b'] }]);
    await storyRendered({ id: 's', parameters: {} } as unknown as StoryContext);
    await cleanupRendered();
    expect(boxes()).toHaveLength(0);
    await storyRendered({
      id: 's',
      parameters: { highlight: { disable: true } },
    } as unknown as StoryContext);
    dispatch(HIGHLIGHT, [{ id: 'ignored', selectors: ['#b'] }]);
    expect(boxes()).toHaveLength(0);
    await cleanupRendered();
  });
});

describe('vision simulator', () => {
  test('filters the page only while a story is shown, keeping other filters', () => {
    const root = document.querySelector<HTMLElement>('#storybook-root');
    if (root === null) throw new Error('no root');
    root.hidden = false;
    document.body.style.filter = 'sepia(1)';
    applyVision('blurred');
    expect(document.body.style.filter).toBe('sepia(1) blur(2px)');
    applyVision('deuteranopia');
    expect(document.body.style.filter).toBe('sepia(1) url("#storybook-a11y-vision-deuteranopia")');
    expect(document.querySelectorAll('#storybook-a11y-vision-filters')).toHaveLength(1);
    applyVision(undefined);
    expect(document.body.style.filter).toBe('sepia(1)');
    document.body.style.filter = '';
    applyVision('grayscale');
    expect(document.body.style.filter).toBe('grayscale(100%)');
    root.hidden = true;
    applyVision('grayscale');
    expect(document.body.style.filter).toBe('');
    // On a docs page, its stories alone (docs.module.css)
    expect(document.body.style.getPropertyValue('--docs-vision')).toBe('grayscale(100%)');
    root.hidden = false;
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    applyVision('nope');
    applyVision('nope');
    expect(document.body.style.getPropertyValue('--docs-vision')).toBe('');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    expect(document.body.style.filter).toBe('');
  });
});

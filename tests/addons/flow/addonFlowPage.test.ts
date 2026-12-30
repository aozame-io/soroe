/** @soroe/addon-flow in the canvas (happy-dom): the page of a flow, for the renderer-free DOM. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type { flowPage as FlowPage } from '../../../packages/addon-flow/src/page';
import type { IndexEntry } from '../../../src/shared/types';
import { hub } from '../../../src/story/run/hub';
import { setupDom } from '../../support/dom';

setupDom();

const story = (id: string, name: string): IndexEntry => ({
  id,
  title: 'Pages/Shop',
  name,
  exportName: name,
  importPath: './shop.stories.ts',
  type: 'story',
  tags: [],
});

const opened: unknown[] = [];
let flowPage: typeof FlowPage;
beforeAll(async () => {
  // happy-dom never loads iframe pages and logs each attempt
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('Iframe page loading is disabled')) logError(...args);
  });
  hub().bridge = {
    post: () => undefined,
    navigate: (target) => {
      opened.push(target);
    },
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [story('shop--list', 'List'), story('shop--empty', 'Empty')],
    storyUrl: (id) => `iframe.html?id=${id}&globals=theme:dark`,
  };
  ({ flowPage } = await import('../../../packages/addon-flow/src/page'));
});
beforeEach(() => {
  document.body.replaceChildren(
    flowPage({
      epic: 'SHOP',
      title: 'Flows/Shopping',
      scenarios: [{ id: 'buy', label: 'Buy' }],
      nodes: [
        {
          id: 'shop',
          data: {
            label: 'Shop',
            stories: [{ id: 'shop--list' }, { id: 'shop--empty', label: 'Sold out' }],
            scenarios: ['buy'],
          },
        },
        { id: 'paid', data: { label: 'Paid?', kind: 'decision', scenarios: ['buy'] } },
        { id: 'gone', data: { label: 'Gone', stories: [{ id: 'shop--gone' }] } },
        { id: 'todo', data: { label: 'Later' } },
      ],
      edges: [
        { id: '1', source: 'shop', target: 'paid', label: 'Pay' },
        { id: '2', source: 'paid', target: 'gone' },
        { id: '3', source: 'paid', target: 'todo', label: 'No' },
      ],
    }),
  );
});

const all = (selector: string): HTMLElement[] => [
  ...document.body.querySelectorAll<HTMLElement>(selector),
];

test('screens are iframes of their stories, with the globals on screen', () => {
  expect(document.querySelector('h1')?.textContent).toBe('Shopping');
  const [frame, ...others] = document.querySelectorAll('iframe');
  expect(others).toEqual([]);
  expect(frame?.title).toBe('Shop');
  expect(frame?.getAttribute('src')).toBe('iframe.html?id=shop--list&globals=theme:dark');
  expect(all('a')[0]?.getAttribute('href')).toBe('./?path=/story/shop--list');
});

test('the menu shows another story of the screen', () => {
  const pick = document.querySelector('select');
  if (pick === null) throw new Error('no menu');
  expect([...pick.options].map((o) => o.textContent)).toEqual(['List', 'Sold out']);
  pick.value = 'shop--empty';
  pick.dispatchEvent(new Event('change'));
  expect(document.querySelector('iframe')?.getAttribute('src')).toContain('id=shop--empty');
  expect(all('a')[0]?.getAttribute('href')).toBe('./?path=/story/shop--empty');
});

test('a click opens the story that is shown; with a modifier key it stays a link', () => {
  // As in the catalog, where the page is in an iframe
  const parent = Object.getOwnPropertyDescriptor(globalThis, 'parent');
  Object.defineProperty(globalThis, 'parent', { value: {}, configurable: true });
  const click = (el: Element | undefined, init: MouseEventInit = {}): boolean => {
    const e = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
    el?.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const [name, cover] = all('a');
  expect([click(name), click(cover)]).toEqual([true, true]);
  expect(opened).toEqual([{ storyId: 'shop--list' }, { storyId: 'shop--list' }]);
  expect(click(name, { ctrlKey: true })).toBe(false);
  expect(opened).toHaveLength(2);
  if (parent === undefined) Reflect.deleteProperty(globalThis, 'parent');
  else Object.defineProperty(globalThis, 'parent', parent);
});

test('a screen without its story says so, and lines to it are drawn as planned', () => {
  expect(document.body.textContent).toContain('There is no story "shop--gone"');
  expect(document.body.textContent).toContain('No story yet');
  const planned = all('path[marker-end]').map((p) =>
    (p.getAttribute('class') ?? '').includes('is-planned'),
  );
  expect(planned).toEqual([false, true, true]);
});

test('every move is in a list, in words', () => {
  expect(all('details li').map((li) => li.textContent)).toEqual([
    'Shop to Paid?: Pay',
    'Paid? to Gone',
    'Paid? to Later: No',
  ]);
});

test('a scenario dims the rest: the screens and the moves that it does not pass', () => {
  const off = (el: Element): boolean => el.classList.value.includes('is-off');
  const dimmed = (): string[] =>
    all('*')
      .filter(off)
      .map((el) => (el instanceof SVGElement ? 'line' : el.textContent))
      .toSorted();
  const press = (name: string): void =>
    all('button')
      .find((b) => b.textContent === name)
      ?.click();
  expect(all('button[aria-pressed="true"]').map((b) => b.textContent)).toEqual(['All']);
  expect(dimmed()).toEqual([]);
  press('Buy');
  expect(all('button[aria-pressed="true"]').map((b) => b.textContent)).toEqual(['Buy']);
  // "Buy" goes from the shop to "Paid?": the two other screens, the two lines to them and the name of one
  const named = (name: string): string =>
    all('*').find((el) => off(el) && el.textContent.startsWith(name))?.textContent ?? `no ${name}`;
  expect(dimmed()).toEqual([named('Gone'), named('Later'), 'No', 'line', 'line'].toSorted());
  expect(all('path[marker-end]').map(off)).toEqual([false, true, true]);
  press('All');
  expect(dimmed()).toEqual([]);
});

test('without scenarios there is nothing to choose, and a screen with one story has no menu', () => {
  // (the shop has two stories, "Gone" has one)
  expect(all('select')).toHaveLength(1);
  const page = flowPage({
    epic: 'ONE',
    nodes: [{ id: 'shop', data: { label: 'Shop', stories: [{ id: 'shop--list' }] } }],
    edges: [],
  });
  expect(
    [...page.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') ?? b.textContent),
  ).toEqual(['Zoom out', 'Zoom in', 'Fit']);
  expect(page.querySelectorAll('select')).toHaveLength(0);
});

test('zoom', () => {
  const press = (name: string): void => all(`button[aria-label="${name}"]`)[0]?.click();
  press('Zoom in');
  expect(document.body.textContent).toContain('125%');
  press('Zoom out');
  expect(document.body.textContent).toContain('100%');
  // Fit: half as wide as the map
  const view = all('[role="region"]')[0];
  const map = view?.firstElementChild?.firstElementChild;
  if (view === undefined || !(map instanceof HTMLElement)) throw new Error('no map');
  const width = Number.parseFloat(map.style.width) / 2;
  Object.defineProperty(view, 'clientWidth', { value: width, configurable: true });
  press('Fit');
  expect(document.body.textContent).toContain('50%');
});

test('a flow without screens', () => {
  const page = flowPage({ epic: 'NEW', nodes: [], edges: [] });
  expect(page.textContent).toBe('UX FlowThis flow has no screens yet.');
});

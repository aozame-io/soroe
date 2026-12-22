/** @soroe/addon-flow in the canvas (happy-dom): the page of a flow, for the renderer-free DOM. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type { flowPage as FlowPage } from '../packages/addon-flow/src/page';
import { hub } from '../src/client/preview/hub';
import type { IndexEntry } from '../src/types';
import { setupDom } from './dom';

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

let flowPage: typeof FlowPage;
beforeAll(async () => {
  // happy-dom never loads iframe pages and logs each attempt
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('Iframe page loading is disabled')) logError(...args);
  });
  hub().bridge = {
    post: () => undefined,
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [story('shop--list', 'List'), story('shop--empty', 'Empty')],
    storyUrl: (id) => `iframe.html?id=${id}&globals=theme:dark`,
  };
  ({ flowPage } = await import('../packages/addon-flow/src/page'));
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

test('a scenario dims the rest', () => {
  const dimmed = (): number => all('*').filter((e) => e.classList.value.includes('is-off')).length;
  const press = (name: string): void =>
    all('button')
      .find((b) => b.textContent === name)
      ?.click();
  expect(dimmed()).toBe(0);
  press('Buy');
  expect(all('button[aria-pressed="true"]').map((b) => b.textContent)).toEqual(['Buy']);
  expect(dimmed()).toBeGreaterThan(0);
  press('All');
  expect(dimmed()).toBe(0);
});

test('zoom', () => {
  const press = (name: string): void => all(`button[aria-label="${name}"]`)[0]?.click();
  press('Zoom in');
  expect(document.body.textContent).toContain('125%');
  press('Zoom out');
  expect(document.body.textContent).toContain('100%');
});

test('a flow without screens', () => {
  const page = flowPage({ epic: 'NEW', nodes: [], edges: [] });
  expect(page.textContent).toBe('UX FlowThis flow has no screens yet.');
});

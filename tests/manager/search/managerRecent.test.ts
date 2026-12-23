/** "Recently opened": what the sidebar shows while the search box is focused and empty, as Storybook. */
import { beforeAll, expect, test } from 'bun:test';

import { recentItems } from '../../../src/client/manager/search/recent';
import type { StoryIndex } from '../../../src/types';
import { flush, setupDom } from '../../dom';
import { $, $$, bootManager, entry, managerConfigScript, path, type Boot } from '../../managerBoot';

setupDom(managerConfigScript());

const entries = [
  entry('Guide', 'Docs', { type: 'docs', tags: ['dev', 'unattached-mdx'] }),
  entry('Forms/Button', 'Docs', { type: 'docs', tags: ['dev', 'autodocs'] }),
  entry('Forms/Button', 'Primary'),
  entry('Forms/Button', 'Danger'),
  entry('Card', 'Basic'),
];
let booted: Boot;

beforeAll(async () => {
  localStorage.setItem('soroe:recentlyOpened', JSON.stringify(['gone--x', 'guide--docs']));
  booted = await bootManager({ url: '/?path=/story/card--basic', entries });
  await flush();
});

const box = (): HTMLInputElement => $('.soroe-search') as HTMLInputElement;
const rows = (): string[] => $$('.soroe-recent li').map((el) => el.textContent);
const stored = (): unknown => JSON.parse(localStorage.getItem('soroe:recentlyOpened') ?? 'null');
const type = async (text: string): Promise<void> => {
  box().value = text;
  box().dispatchEvent(new Event('input'));
  await flush(90); // the box waits 60 ms for more typing
};
/** Focus that arrives: a box that kept the focus gets no new event. */
const enter = async (): Promise<void> => {
  box().blur();
  await flush(10);
  box().focus();
  await flush();
};
const leave = async (): Promise<void> => {
  box().blur();
  await flush(10);
};

test('one row per component, a page by its own name, gone entries left out', () => {
  const index: StoryIndex = { v: 5, entries: Object.fromEntries(entries.map((e) => [e.id, e])) };
  const ids = [
    'forms/button--danger',
    'gone',
    'forms/button--primary',
    'forms/button--docs',
    'guide--docs',
    'card--basic',
  ];
  expect(recentItems(index, ids)).toEqual([
    { id: 'forms/button--danger', kind: 'component', label: 'Button', path: 'Forms' },
    { id: 'forms/button--docs', kind: 'docs', label: 'Docs', path: 'Forms / Button' },
    { id: 'guide--docs', kind: 'docs', label: 'Guide', path: '' },
    { id: 'card--basic', kind: 'component', label: 'Card', path: '' },
  ]);
  expect(recentItems(index, [])).toEqual([]);
});

test('the tree stays until the search box has the focus; then the list, newest first', async () => {
  expect($$('.soroe-recent')).toHaveLength(0);
  expect($$('[role="tree"]')).toHaveLength(1);
  expect(stored()).toEqual(['card--basic', 'gone--x', 'guide--docs']);
  await enter();
  expect($$('[role="tree"]')).toHaveLength(0);
  expect($('.soroe-recent h2').textContent).toBe('Recently opened');
  expect(rows()).toEqual(['Card', 'Guide']);
});

test('typing brings the tree back, and an empty box the list', async () => {
  await enter();
  await type('but');
  expect($$('.soroe-recent')).toHaveLength(0);
  expect($('[role="tree"]').textContent).toContain('Button');
  await type('');
  expect(rows()).toEqual(['Card', 'Guide']);
});

test('a row opens its entry and the tree comes back', async () => {
  await enter();
  const link = $('.soroe-recent li:nth-child(2) a');
  expect(link.getAttribute('href')).toBe('?path=/docs/guide--docs');
  // a press on the list leaves the focus in the box
  const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  link.dispatchEvent(press);
  expect(press.defaultPrevented).toBe(true);
  link.click();
  await flush();
  expect(path()).toBe('/docs/guide--docs');
  expect($$('.soroe-recent')).toHaveLength(0);
  expect($$('[role="tree"]')).toHaveLength(1);
  expect(document.activeElement).not.toBe(box());
  expect(stored()).toEqual(['guide--docs', 'card--basic', 'gone--x']);
});

test('stories of one component share a row, which opens the one seen last', async () => {
  booted.api.selectStory('forms/button--primary');
  booted.api.selectStory('forms/button--danger');
  await enter();
  expect(rows()).toEqual(['ButtonForms', 'Guide', 'Card']);
  expect($('.soroe-recent a').getAttribute('href')).toBe('?path=/story/forms/button--danger');
});

test('the box losing the focus brings the tree back, so Tab goes on to the tree', async () => {
  await enter();
  const stops = $$('.soroe-recent a, .soroe-recent button').map((el) => el.tabIndex);
  expect(stops).toEqual([-1, -1, -1, -1]);
  await leave();
  expect($$('.soroe-recent')).toHaveLength(0);
  expect($$('[role="tree"]')).toHaveLength(1);
});

const press = async (name: 'ArrowDown' | 'ArrowUp' | 'Enter'): Promise<boolean> => {
  const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
  box().dispatchEvent(e);
  await flush();
  return e.defaultPrevented;
};
const active = (): string | undefined =>
  document.querySelector(`#${box().getAttribute('aria-activedescendant') ?? 'none'}`)?.textContent;

test('the arrow keys in the box walk the rows and the Clear button, around the ends', async () => {
  await enter();
  expect(box().hasAttribute('aria-activedescendant')).toBe(false);
  expect(await press('ArrowDown')).toBe(true);
  expect(active()).toBe('ButtonForms');
  await press('ArrowDown');
  await press('ArrowDown');
  expect(active()).toBe('Card');
  await press('ArrowDown');
  expect($('#soroe-recent-active').getAttribute('aria-label')).toBe('Clear recently opened items');
  await press('ArrowDown');
  expect(active()).toBe('ButtonForms');
  await press('ArrowUp');
  await press('ArrowUp');
  expect(active()).toBe('Card');
  // typing ends it
  await type('x');
  expect(box().hasAttribute('aria-activedescendant')).toBe(false);
  await type('');
  expect($$('#soroe-recent-active')).toHaveLength(0);
  // without a list, the arrows are the box's own
  await leave();
  expect(await press('ArrowDown')).toBe(false);
});

test('Enter opens the row the arrows are on', async () => {
  await enter();
  await press('ArrowUp'); // from nothing: the Clear button
  await press('ArrowUp');
  expect(active()).toBe('Card');
  await press('Enter');
  expect(path()).toBe('/story/card--basic');
  expect($$('.soroe-recent')).toHaveLength(0);
  expect(box().hasAttribute('aria-activedescendant')).toBe(false);
});

test('"Clear" keeps only the entry on screen', async () => {
  await enter();
  await press('ArrowUp');
  await press('Enter');
  expect(stored()).toEqual(['card--basic']);
  expect($$('.soroe-recent')).toHaveLength(0);
  await enter();
  expect(rows()).toEqual(['Card']);
  $('.soroe-recent button').click();
  await flush();
  expect($$('[role="tree"]')).toHaveLength(1);
});

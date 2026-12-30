/** "Recently opened": what the search shows while nothing is typed, as Storybook. */
import { beforeAll, expect, test } from 'bun:test';

import type { StoryIndex } from '../../../src/shared/types';
import { recentItems } from '../../../src/ui/manager/search/recent';
import { flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  key,
  managerConfigScript,
  path,
  type Boot,
} from '../../support/managerBoot';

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

const rows = (): string[] => $$('#soroe-search [role="option"]').map((el) => el.textContent);
const chosen = (): string | undefined =>
  document.querySelector('#soroe-search [aria-selected="true"]')?.textContent;
const stored = (): unknown => JSON.parse(localStorage.getItem('soroe:recentlyOpened') ?? 'null');
const open = async (): Promise<void> => {
  $('.soroe-open-search').click();
  await flush();
};
const press = async (name: string): Promise<void> => {
  key(name, {}, $('#soroe-search input'));
  await flush();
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

test('before anything is typed, the search lists what was opened last, newest first', async () => {
  expect(stored()).toEqual(['card--basic', 'gone--x', 'guide--docs']);
  await open();
  expect($('#soroe-search [role="group"]').getAttribute('aria-label')).toBe('Recently opened');
  expect(rows()).toEqual(['CardComponent', 'GuideDocs page']);
  // Card is on the screen: Enter goes back to the one before
  expect(chosen()).toBe('GuideDocs page');
  await press('Enter');
  expect(path()).toBe('/docs/guide--docs');
  expect($$('#soroe-search')).toHaveLength(0);
  expect(stored()).toEqual(['guide--docs', 'card--basic', 'gone--x']);
});

test('stories of one component share a row, which opens the one seen last', async () => {
  booted.api.selectStory('forms/button--primary');
  booted.api.selectStory('forms/button--danger');
  await open();
  expect(rows()).toEqual(['ButtonComponent · Forms', 'GuideDocs page', 'CardComponent']);
  expect($('#soroe-search [role="option"]').getAttribute('href')).toBe(
    '?path=/story/forms/button--danger',
  );
});

test('"Clear" keeps only the entry on screen', async () => {
  $('[aria-label="Clear recently opened items"]').click();
  await flush();
  expect(stored()).toEqual(['forms/button--danger']);
  expect(rows()).toEqual(['ButtonComponent · Forms']);
  expect($$('[aria-label="Clear recently opened items"]')).toHaveLength(0);
  await press('Escape');
});

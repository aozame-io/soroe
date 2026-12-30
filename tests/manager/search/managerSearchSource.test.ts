/** The search window with an addon that has its own way to search (`experimental_setSearchSource`). */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type { SearchFinding, SearchSource } from '../../../src/manager';
import type { SearchPart } from '../../../src/shared/search/parts';
import { flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  devMessage,
  entry,
  key,
  managerConfigScript,
  path,
} from '../../support/managerBoot';

setupDom(managerConfigScript({}));

const part = (kind: SearchPart['kind'], id: string, name: string, text = ''): SearchPart => ({
  kind,
  id,
  name,
  text,
});
const parts = [
  part('page', 'guide--docs', 'Colors', 'The one that stops everything is red.'),
  ...Array.from({ length: 6 }, (_, i) => part('page', 'guide--docs', `Part ${i}`, 'whitespace')),
];
const LOGIN = part('component', 'login', 'Login', 'Who you are.');
const TONE = part('prop', 'button', 'tone', 'Danger or not');

/** What the addon was asked, and how it answers. */
let asked: { query: string; answer: (findings: SearchFinding[]) => void; fail: () => void }[] = [];
let refreshed = 0;
const source: SearchSource = {
  title: () => 'Near',
  loading: () => 'Getting ready…',
  isFirst: (query) => query.includes(' '),
  find: (query) => {
    const { promise, resolve, reject } = Promise.withResolvers<SearchFinding[]>();
    asked.push({
      query,
      answer: resolve,
      fail: () => {
        reject(new Error('no model'));
      },
    });
    return promise;
  },
  refresh: () => {
    refreshed += 1;
  },
};

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/card--basic',
    entries: [
      entry('Guide', 'Docs', { type: 'docs', tags: ['dev', 'unattached-mdx'] }),
      entry('Button', 'Docs', { type: 'docs', tags: ['dev', 'autodocs'] }),
      entry('Button', 'Primary', { tags: ['dev', 'autodocs'] }),
      entry('Login', 'Empty'),
      entry('Card', 'Basic'),
    ],
    fetchOther: (url) =>
      url === './soroe-search.json' ? Response.json({ v: 1, parts }) : undefined,
  });
  const { experimental_setSearchSource } = await import('../../../src/manager');
  experimental_setSearchSource(source);
});

/** Longer than the pause that the search waits for. */
const PAUSE = 200;
const box = (): HTMLInputElement => $('#soroe-search input') as HTMLInputElement;
const type = async (text: string): Promise<void> => {
  if (document.querySelector('#soroe-search') === null) key('k', { ctrlKey: true });
  await flush();
  box().value = text;
  box().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(10);
};
const answer = async (...findings: SearchFinding[]): Promise<void> => {
  asked.at(-1)?.answer(findings);
  await flush(10);
};
/** The sections in their order, each with its rows. */
const shown = (): Record<string, string[]> =>
  Object.fromEntries(
    $$('#soroe-search [role="group"]').map((group) => [
      group.getAttribute('aria-label') ?? '',
      Array.from(group.querySelectorAll('[role="option"]'), (row) => row.textContent),
    ]),
  );
const chosen = (): string | undefined =>
  document.querySelector('#soroe-search [aria-selected="true"]')?.textContent;
const status = (): string => $('#soroe-search [role="status"]').textContent;

beforeEach(async () => {
  await type('');
  asked = [];
});

// First: the first answer is the one that takes a while
test('until the first answer it says so, and what comes then moves neither the choice nor a click', async () => {
  await type('one that stops');
  expect($('#soroe-search [aria-label="Near"]').textContent).toBe('NearGetting ready…');
  key('ArrowDown', {}, box());
  await flush();
  expect(chosen()).toStartWith('Colors');
  await flush(PAUSE);
  expect(asked.map(({ query }) => query)).toEqual(['one that stops']);
  await answer(LOGIN);
  expect(Object.keys(shown())).toEqual(['Near', 'In docs and descriptions']);
  expect(chosen()).toStartWith('Colors');
  $('#soroe-search [role="option"]').click();
  await flush();
  expect($$('#soroe-search')).toHaveLength(1);
});

test('a sentence: its results come first, with the first one chosen', async () => {
  await type('a way to sign in');
  expect(status()).toBe('');
  await flush(PAUSE);
  await answer(LOGIN, TONE, part('page', 'gone--docs', 'Gone'));
  expect(shown()).toEqual({
    Near: ['LoginComponent · LoginWho you are.', 'toneProp · ButtonDanger or not'],
  });
  expect(chosen()).toStartWith('Login');
  key('Enter', {}, box());
  await flush();
  expect(path()).toBe('/story/login--empty');
});

test('it is asked once the typing pauses, and an older answer is not shown', async () => {
  await type('a w');
  await type('a wa');
  await flush(PAUSE);
  const [first] = asked;
  await type('a way');
  await flush(PAUSE);
  expect(asked.map(({ query }) => query)).toEqual(['a wa', 'a way']);
  first?.answer([TONE]);
  await flush(10);
  expect(shown()['Near']).toBeUndefined();
  await answer(LOGIN);
  expect(shown()['Near']).toHaveLength(1);
});

test('a word that is found often keeps its results alone; one that is hardly found gets more', async () => {
  await type('whitespace');
  await flush(PAUSE);
  await answer(LOGIN);
  expect(Object.keys(shown())).toEqual(['In docs and descriptions']);
  await type('button');
  await flush(PAUSE);
  // What the words have found is not repeated
  await answer(part('component', 'button', 'Button'), LOGIN);
  expect(shown()).toEqual({
    'In names': ['ButtonComponent'],
    Near: ['LoginComponent · LoginWho you are.'],
  });
  expect(chosen()).toStartWith('Button');
});

test('Enter right after typing waits for the new results, and opens what the words have found at once', async () => {
  await type('a way to sign in');
  await flush(PAUSE);
  await answer(TONE);
  await type('a way to sign in here');
  key('Enter', {}, box());
  await flush(PAUSE);
  expect($$('#soroe-search')).toHaveLength(1);
  await answer(LOGIN);
  expect($$('#soroe-search')).toHaveLength(0);
  expect(path()).toBe('/story/login--empty');
  // Results of the earlier words stand above, but are not chosen
  await type('stops everything');
  expect(shown()['Near']).toHaveLength(1);
  expect(chosen()).toStartWith('Colors');
  key('Enter', {}, box());
  await flush();
  expect(path()).toBe('/docs/guide--docs');
});

test('the dev server changed the sources: the same words are asked again', async () => {
  await type('a way to sign in');
  await flush(PAUSE);
  await answer(TONE);
  await devMessage({ type: 'index', indexChanged: false, files: ['src/Login.tsx'] });
  await flush(PAUSE);
  expect(refreshed).toBe(1);
  expect(asked).toHaveLength(2);
  await answer(LOGIN);
  expect(shown()['Near']).toEqual(['LoginComponent · LoginWho you are.']);
});

// Last: it is not asked again after that
test('when it fails, the search by words is as it is without it', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
  await type('no such thing');
  await flush(PAUSE);
  asked.at(-1)?.fail();
  await flush(10);
  expect(shown()).toEqual({});
  expect(status()).toBe('Nothing found.');
  await type('stops everything');
  await flush(PAUSE);
  expect(asked).toHaveLength(1);
  expect(Object.keys(shown())).toEqual(['In docs and descriptions']);
  expect(String(warn.mock.calls[0]?.[0])).toContain('only words are searched');
  warn.mockRestore();
});

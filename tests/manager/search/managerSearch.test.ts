/** The search window: names and the catalog's texts, which are loaded with the first search. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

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
  type Boot,
} from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    refs: [{ id: 'other', title: 'Other', url: 'https://other.example' }],
    tags: { secret: { hideFromFilterPanel: true } },
  }),
);

const part = (kind: SearchPart['kind'], id: string, name: string, text = ''): SearchPart => ({
  kind,
  id,
  name,
  text,
});
const many = Array.from({ length: 70 }, (_, i) =>
  part('page', 'guide--docs', `Part ${i}`, 'about whitespace'),
);
let parts = [
  part('page', 'guide--docs', 'Colors', 'Danger is red.'),
  part('component', 'button', 'Button', 'Starts an action.'),
  part('component', 'card', 'Card'),
  part('prop', 'button', 'tone', 'Danger or not'),
  part('prop', 'card', 'elevation', 'How high'),
  part('story', 'button--primary', 'Primary', 'The usual one'),
  part('story', 'card--basic', 'Basic', 'A flat one'),
  part('page', 'gone--docs', 'Gone', 'Danger'),
  ...many,
];
const asked: string[] = [];
let booted: Boot;

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/card--basic',
    entries: [
      entry('Guide', 'Docs', { type: 'docs', tags: ['dev', 'unattached-mdx'] }),
      entry('Button', 'Docs', { type: 'docs', tags: ['dev', 'autodocs'] }),
      entry('Button', 'Primary', { tags: ['dev', 'autodocs', 'beta'] }),
      entry('Button', 'Danger', { tags: ['dev', 'autodocs', 'beta', 'secret'] }),
      entry('Card', 'Basic'),
    ],
    fetchOther: (url) => {
      asked.push(url);
      if (url === 'https://other.example/index.json')
        return Response.json({
          v: 5,
          entries: { 'x--docs': entry('X', 'Docs', { type: 'docs' }) },
        });
      if (url === 'https://other.example/soroe-search.json')
        return Response.json({ v: 1, parts: [part('page', 'x--docs', 'Far', 'Danger there')] });
      return url === './soroe-search.json' ? Response.json({ v: 1, parts }) : undefined;
    },
  });
  // The preview is ready to be told what to show
  globalThis.dispatchEvent(
    new MessageEvent('message', {
      origin: location.origin,
      source: booted.preview.win,
      data: { soroe: true, type: 'previewReady', globalTypes: {}, initialGlobals: {} },
    }),
  );
  await flush();
});

const box = (): HTMLInputElement => $('#soroe-search input') as HTMLInputElement;
const search = async (text: string): Promise<void> => {
  if (document.querySelector('#soroe-search') === null) key('k', { ctrlKey: true });
  await flush();
  box().value = text;
  box().dispatchEvent(new Event('input', { bubbles: true }));
  await flush(10);
};
const group = (name: string): string[] =>
  $$(`#soroe-search [role="group"][aria-label="${name}"] [role="option"]`).map(
    (el) => el.textContent,
  );
const names = (): string[] => group('In names');
const results = (): string[] => group('In docs and descriptions');
const chosen = (): string | undefined =>
  document.querySelector('#soroe-search [aria-selected="true"]')?.textContent;
const status = (): string => $('#soroe-search [role="status"]').textContent;
const first = (): HTMLElement => $('#soroe-search [role="option"]');
const loads = (): number => asked.filter((u) => u.includes('soroe-search')).length;

beforeEach(async () => {
  await search('');
});

test('nothing is loaded before a search, and then once', async () => {
  expect(loads()).toBe(0);
  await search('danger');
  await search('danger r');
  expect(loads()).toBe(2); // this catalog's and the composed one's
});

test('names come first, then texts, with what they are and where; the sidebar stays whole', async () => {
  const before = $('[role="tree"]').textContent;
  await search('danger');
  expect($('[role="tree"]').textContent).toBe(before);
  expect(names()).toEqual(['DangerStory · Button']);
  expect(results()).toEqual([
    'ColorsDocs page · GuideDanger is red.',
    'toneProp · ButtonDanger or not',
    'FarDocs page · Other / XDanger there',
  ]);
  expect($$('#soroe-search mark').map((m) => m.textContent)).toEqual([
    'Danger',
    'Danger',
    'Danger',
    'Danger',
  ]);
  expect(status()).toBe('4 results');
});

test('a component stands for its stories, and words may be in the title and in the text', async () => {
  await search('button');
  expect(names()).toEqual(['ButtonComponent']);
  expect(first().getAttribute('href')).toBe('?path=/story/button--primary');
  await search('button danger');
  expect(names()).toEqual(['DangerStory · Button']);
  await search('button action');
  expect(names()).toEqual([]);
  expect(results()).toEqual(['ButtonComponent · ButtonStarts an action.']);
  await search('guide');
  expect(names()).toEqual(['GuideDocs page']);
  await search('zzz');
  expect(status()).toBe('Nothing found.');
});

test('a result opens the page, and the preview is told what to show there', async () => {
  await search('danger red');
  first().click();
  await flush();
  expect($$('#soroe-search')).toHaveLength(0);
  expect(path()).toBe('/docs/guide--docs');
  const selected = (): unknown =>
    booted.preview.posted.findLast((m) => (m as { type?: unknown }).type === 'selectStory');
  expect(selected()).toMatchObject({
    id: 'guide--docs',
    reveal: { words: ['danger', 'red'], under: 'Colors' },
  });
  // Once: opening the page again starts at its top
  booted.api.selectStory('card--basic');
  expect(selected()).not.toHaveProperty('reveal');
});

test('the arrow keys choose a row, around the ends, and Enter opens it', async () => {
  await search('danger');
  expect(chosen()).toStartWith('Danger');
  key('ArrowDown', {}, box());
  await flush();
  expect(chosen()).toStartWith('Colors');
  expect(box().getAttribute('aria-activedescendant')).toBe(
    $('#soroe-search [aria-selected="true"]').id,
  );
  key('ArrowUp', {}, box());
  await flush();
  key('ArrowUp', {}, box());
  await flush();
  expect(chosen()).toStartWith('Far');
  key('ArrowUp', {}, box());
  await flush();
  // The Enter that ends a word of an input method opens nothing
  key('Enter', { isComposing: true }, box());
  expect($$('#soroe-search')).toHaveLength(1);
  key('Enter', {}, box());
  await flush();
  expect(path()).toBe('/docs/button--docs');
});

test('it opens where the reader was, and Escape closes it', async () => {
  await search('danger');
  key('ArrowDown', {}, box());
  await flush();
  key('Escape', {}, box());
  await flush();
  expect($$('#soroe-search')).toHaveLength(0);
  key('k', { ctrlKey: true });
  await flush();
  expect(box().value).toBe('danger');
  expect(chosen()).toStartWith('Colors');
  // Pressed again, there is still one
  key('k', { ctrlKey: true });
  expect($$('#soroe-search')).toHaveLength(1);
  $('#soroe-search [aria-label="Close search"]').click();
  await flush();
  expect($$('#soroe-search')).toHaveLength(0);
});

test('a row under the pointer is chosen, and a press beside the window closes it', async () => {
  await search('danger');
  $$('#soroe-search [role="option"]')[2]?.dispatchEvent(
    new MouseEvent('mousemove', { bubbles: true }),
  );
  await flush();
  expect(chosen()).toStartWith('tone');
  $('#soroe-search [role="status"]').click();
  expect($$('#soroe-search')).toHaveLength(1);
  $('#soroe-search').click();
  await flush();
  expect($$('#soroe-search')).toHaveLength(0);
});

test('beside the results, the chosen page is shown in a preview of its own', async () => {
  await search('danger red');
  const before = booted.preview.posted.length;
  globalThis.dispatchEvent(
    new MessageEvent('message', {
      origin: location.origin,
      source: booted.preview.win,
      data: { soroe: true, type: 'previewReady', globalTypes: {}, initialGlobals: {} },
    }),
  );
  await flush(150);
  expect(booted.preview.posted.slice(before)).toContainEqual(
    expect.objectContaining({
      type: 'selectStory',
      id: 'guide--docs',
      viewMode: 'docs',
      autoplay: false,
      reveal: { id: 'guide--docs', words: ['danger', 'red'], under: 'Colors' },
    }),
  );
  await search('far there');
  expect($('#soroe-search').textContent).toContain('No preview: this is from another catalog.');
});

test('without a docs page, a prop opens the Controls of a story', async () => {
  await search('elevation');
  const link = first();
  expect(link.getAttribute('href')).toBe('?path=/story/card--basic');
  // The browser opens a tab
  const inTab = new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true });
  link.dispatchEvent(inTab);
  expect(inTab.defaultPrevented).toBe(false);
  link.click();
  expect(path()).toBe('/story/card--basic');
  await flush();
  await search('flat');
  expect(first().getAttribute('href')).toBe('?path=/story/card--basic');
});

test("a tag is found once for each component; Storybook's own and hidden ones are not", async () => {
  await search('beta');
  expect(results()).toEqual(['betaTag · Button']);
  await search('autodocs');
  expect(results()).toEqual([]);
  await search('secret');
  expect(results()).toEqual([]);
});

test('many results are drawn as the reader gets to them', async () => {
  await search('whitespace');
  expect(results()).toHaveLength(50);
  expect(status()).toBe('70 results');
  $('#soroe-search [role="listbox"]').parentElement?.dispatchEvent(new Event('scroll'));
  await flush();
  expect(results()).toHaveLength(70);
  // By the keys too: the last one is one step up from the first
  await search('about whitespace');
  expect(results()).toHaveLength(50);
  key('ArrowUp', {}, box());
  await flush();
  expect(chosen()).toStartWith('Part 69');
});

test('the dev server changed the sources: the texts are loaded again', async () => {
  await search('danger red');
  expect(results()).toHaveLength(1);
  parts = [part('page', 'guide--docs', 'Colors', 'Danger is orange.')];
  await devMessage({ type: 'index', indexChanged: false, files: ['docs/guide.md'] });
  await flush();
  expect(results()).toEqual([]);
  await search('orange');
  expect(results()).toHaveLength(1);
});

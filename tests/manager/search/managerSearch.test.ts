/** The search in the catalog's texts, in the sidebar: loaded with the first search, below the tree. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import type { SearchPart } from '../../../src/search/parts';
import { flush, setupDom } from '../../dom';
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
} from '../../managerBoot';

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

const box = (): HTMLInputElement => $('.soroe-search') as HTMLInputElement;
const search = async (text: string): Promise<void> => {
  box().value = text;
  box().dispatchEvent(new Event('input'));
  await flush(90); // the box waits 60 ms for more typing
};
const results = (): string[] => $$('.soroe-result').map((el) => el.textContent);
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

test('names are in the tree, texts below it, with what they are and where', async () => {
  await search('danger');
  expect($('[role="tree"]').textContent).toContain('Danger');
  expect(results()).toEqual([
    'ColorsDocs page · GuideDanger is red.',
    'toneProp · ButtonDanger or not',
    'FarDocs page · Other/XDanger there',
  ]);
  expect($$('.soroe-result mark').map((m) => m.textContent)).toEqual([
    'Danger',
    'Danger',
    'Danger',
  ]);
  expect($('.soroe-live').textContent).toBe('4 results');
});

test('words may be in the title and in the text', async () => {
  await search('button action');
  expect(results()).toEqual(['ButtonComponent · ButtonStarts an action.']);
  expect($('.soroe-sidebar-body').textContent).not.toContain('No stories match');
  // Only its name: the tree has it
  await search('card');
  expect(results()).toEqual([]);
  await search('zzz');
  expect($('.soroe-sidebar-body').textContent).toBe('No stories match your search.');
});

test('a result opens the page, and the preview is told what to show there', async () => {
  await search('danger red');
  $('.soroe-result').click();
  await flush();
  expect(path()).toBe('/docs/guide--docs');
  const selected = (): unknown =>
    booted.preview.posted.findLast((m) => (m as { type?: unknown }).type === 'selectStory');
  expect(selected()).toMatchObject({
    id: 'guide--docs',
    reveal: { words: ['danger', 'red'], under: 'Colors' },
  });
  // Once: opening the page again starts at its top
  $('.soroe-leaf[data-id="card--basic"], .soroe-result');
  booted.api.selectStory('card--basic');
  expect(selected()).not.toHaveProperty('reveal');
});

test('Enter opens the first result when no name matches', async () => {
  await search('usual');
  key('Enter', {}, box());
  // The description of a story is on the docs page
  expect(path()).toBe('/docs/button--docs');
});

test('without a docs page, a prop opens the Controls of a story', async () => {
  await search('elevation');
  const link = $('.soroe-result') as HTMLAnchorElement;
  expect(link.getAttribute('href')).toBe('?path=/story/card--basic');
  link.click();
  expect(path()).toBe('/story/card--basic');
  // The browser opens a tab
  const inTab = new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true });
  link.dispatchEvent(inTab);
  expect(inTab.defaultPrevented).toBe(false);
  await search('flat');
  expect($('.soroe-result').getAttribute('href')).toBe('?path=/story/card--basic');
});

test("a tag is found once for each component; Storybook's own and hidden ones are not", async () => {
  await search('beta');
  expect(results()).toEqual(['betaTag · Button']);
  await search('autodocs');
  expect(results()).toEqual([]);
  await search('secret');
  expect(results()).toEqual([]);
});

test('many results are drawn in steps', async () => {
  await search('whitespace');
  expect(results()).toHaveLength(30);
  const more = (): HTMLElement | undefined =>
    $$('.soroe-sidebar-body button').find((b) => b.textContent === 'Show more');
  more()?.click();
  more()?.click();
  expect(results()).toHaveLength(70);
  expect(more()).toBeUndefined();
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

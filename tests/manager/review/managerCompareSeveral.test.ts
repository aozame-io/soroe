/** Comparing with one of several catalogs from before (`compare` in the config as a list). */
import { beforeAll, expect, test } from 'bun:test';

import { deliver, flush, setupDom, waitFor } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    compare: [
      { url: 'https://main.example', title: 'main' },
      { url: 'https://v1.example', title: 'v1.0' },
      { url: 'https://old.example' },
    ],
  }),
);

let booted: Boot;
const asked: string[] = [];
const layer = (): HTMLElement => $('.soroe-layer');
const bar = (): HTMLElement => $('.soroe-bar');
const frame = (): HTMLIFrameElement | null => layer().querySelector('iframe');
const button = (label: string): HTMLElement => {
  const found = $$('button').find((b) => b.getAttribute('aria-label')?.startsWith(label) === true);
  if (found === undefined) throw new Error(`no button ${label}`);
  return found;
};
const options = (): HTMLElement[] => $$('[role="listbox"] [role="option"]');
const choose = async (value: string): Promise<void> => {
  button('Compare with').click();
  await flush();
  options()
    .find((o) => o.dataset['value'] === value)
    ?.click();
  await flush();
};

/** The stories each catalog had: the first release had no card yet. */
const had: Record<string, string[][]> = {
  'https://main.example': [
    ['Button', 'Primary'],
    ['Card', 'Basic'],
  ],
  'https://v1.example': [['Button', 'Primary']],
};

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--primary&compare=side',
    entries: [entry('Button', 'Primary'), entry('Card', 'Basic')],
    fetchOther: (url) => {
      const origin = Object.keys(had).find((o) => url.startsWith(`${o}/`));
      if (url.startsWith('https://old.example/')) return new Response('', { status: 404 });
      if (origin === undefined) return undefined;
      asked.push(url);
      const old = (had[origin] ?? []).map(([title = '', name = '']) => entry(title, name));
      return Response.json({ v: 5, entries: Object.fromEntries(old.map((e) => [e.id, e])) });
    },
  });
  deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, booted.preview.win);
});

test('opens with the first catalog, and loads no other', async () => {
  await waitFor(() => frame() !== null);
  expect(frame()?.src).toStartWith('https://main.example/iframe.html?id=button--primary');
  expect(frame()?.title).toBe('main: Story preview');
  expect(asked).toEqual(['https://main.example/index.json']);
  expect(location.search).not.toContain('compareWith');
});

test('lists the catalogs in the order of the config; one without a title by its address', async () => {
  expect(button('Compare with').getAttribute('aria-label')).toBe('Compare with: main');
  button('Compare with').click();
  await flush();
  expect(options().map((o) => o.dataset['value'])).toEqual(['main', 'v1-0', 'compare']);
  expect(options().map((o) => o.textContent)).toEqual(['main', 'v1.0', 'https://old.example']);
  // A title says nothing about where the catalog is: the tooltip does
  expect(options().map((o) => o.title)).toEqual(['https://main.example', 'https://v1.example', '']);
  button('Compare with').click();
  await flush();
});

test('another catalog shows the same story in the same view, and is named in the address', async () => {
  await choose('v1-0');
  await waitFor(() => frame()?.src.startsWith('https://v1.example/') === true);
  expect(frame()?.src).toStartWith('https://v1.example/iframe.html?id=button--primary');
  expect(frame()?.title).toBe('v1.0: Story preview');
  expect(asked).toEqual(['https://main.example/index.json', 'https://v1.example/index.json']);
  expect(location.search).toContain('compare=side');
  expect(location.search).toContain('compareWith=v1-0');
});

test('a catalog without the story says so, and the list stays to choose another', async () => {
  booted.api.selectStory('card--basic');
  await flush();
  expect(bar().textContent).toContain('This story is not in “v1.0”');
  expect(layer().hidden).toBe(true);
  await choose('main');
  await waitFor(() => frame() !== null);
  expect(frame()?.src).toStartWith('https://main.example/iframe.html?id=card--basic');
  expect(location.search).not.toContain('compareWith');
});

test('a catalog that cannot be loaded says so with its address', async () => {
  await choose('compare');
  await waitFor(() => bar().textContent.includes('Could not load'));
  expect(bar().textContent).toContain(
    'Could not load “https://old.example” from https://old.example.',
  );
  expect(location.search).toContain('compareWith=compare');
});

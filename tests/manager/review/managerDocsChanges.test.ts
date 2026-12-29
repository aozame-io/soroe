/** Docs pages in a catalog built with `--review`: their changed lines, in the list and in the compare mode. */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { $, $$, bootManager, entry, managerConfigScript, path } from '../../managerBoot';

setupDom(
  managerConfigScript({
    dev: false,
    review: true,
    compare: { url: 'https://before.example/', title: 'main' },
  }),
);

const patchOf = (file: string, lines: string): string =>
  `diff --git a/${file} b/${file}\n--- a/${file}\n+++ b/${file}\n@@ -1,2 +1,3 @@\n${lines}`;
const page = (title: string) =>
  entry(title, 'Docs', {
    type: 'docs',
    importPath: `./src/${title}.mdx`,
    tags: ['dev', 'unattached-mdx'],
  });
const LIST = {
  since: 'origin/main',
  new: [],
  modified: ['button--primary'],
  affected: [],
  shared: [],
  unreachable: [],
  docs: [
    {
      status: 'modified',
      id: 'guide--docs',
      file: 'src/Guide.mdx',
      patch: patchOf('src/Guide.mdx', ' # Guide\n-Old words\n+New words\n++++\n'),
    },
    { status: 'deleted', file: 'src/Gone.mdx', patch: patchOf('src/Gone.mdx', '-Gone\n') },
    { status: 'moved', file: 'src/Unknown.mdx', patch: '' },
  ],
};

beforeAll(async () => {
  await bootManager({
    url: '/?path=/docs/guide--docs',
    entries: [entry('Button', 'Primary'), page('Guide'), page('Same')],
    fetchOther: (url) => (url.includes('review.json') ? Response.json(LIST) : undefined),
  });
  // The build adds it to the manager of a catalog with a list
  await import('../../../src/client/manager/review/docsDiff');
});

const press = async (el: HTMLElement | null | undefined): Promise<void> => {
  if (!el) throw new Error('nothing to press');
  el.click();
  await flush();
};
const layer = (): HTMLElement => $('.soroe-layer');
const choose = (name: string): Promise<void> =>
  press(
    $$('.soroe-bar label')
      .find((l) => l.textContent === name)
      ?.querySelector('input'),
  );
const canvasFrame = (): HTMLElement => $('.soroe-frame-wrap > iframe');

test('usual browsing shows the page', () => {
  expect(layer().hidden).toBe(true);
  expect(canvasFrame().inert).toBeFalsy();
});

test('the compare mode shows the lines of a changed page, with their signs', async () => {
  await press($('.soroe-sidebar [aria-label="Compare mode"]'));
  await waitFor(() => layer().hidden === false);
  expect(path()).toBe('/docs/guide--docs');
  const shown = layer().textContent;
  expect(shown).toContain('Old words');
  expect(shown).toContain('New words');
  expect(shown).toContain('+2');
  expect(shown).toContain('−1');
  // Nothing behind the lines takes the keyboard
  expect(canvasFrame().inert).toBe(true);
});

test('the page itself is one press away', async () => {
  await choose('Page');
  expect(layer().hidden).toBe(true);
  expect(canvasFrame().inert).toBe(false);
  await choose('Changed lines');
  expect(layer().hidden).toBe(false);
});

test('an unchanged page stays, and the bar says that it did not change', async () => {
  await press($$('.soroe-changes input')[0]);
  await press($('.soroe-leaf[data-id="same--docs"]'));
  expect(layer().hidden).toBe(true);
  expect($('.soroe-bar').textContent).toBe('This page has not changed since “origin/main”.');
});

test('the list has a row for each page, also a deleted one, and leaves out what it does not know', async () => {
  await press($('.soroe-review-entry'));
  expect($$('.soroe-review-collection h2').map((h) => h.textContent)).toEqual([
    'Modified stories',
    'Docs pages',
  ]);
  expect($('.soroe-review-meta').textContent).toBe('Showing 1 story for quick review');
  const rows = $$('.soroe-review-rows summary');
  expect(rows.map((r) => r.querySelector('code')?.textContent)).toEqual([
    'src/Guide.mdx',
    'src/Gone.mdx',
  ]);
  expect(rows[0]?.textContent).toContain('Lines added: 2, removed: 1');
  expect(rows[1]?.textContent).toContain('Deleted');
});

test('a row opens to its lines, and to the page', async () => {
  const row = $('.soroe-review-rows details');
  if (!(row instanceof HTMLDetailsElement)) throw new Error('no row');
  row.open = true;
  row.dispatchEvent(new Event('toggle'));
  await flush();
  expect(row.textContent).toContain('New words');
  await press([...row.querySelectorAll('button')].find((b) => b.textContent === 'Open the page'));
  expect(path()).toBe('/docs/guide--docs');
  expect($('.soroe-review-bar-title').textContent).toContain('Guide');
  expect(layer().hidden).toBe(false);
});

/** The changes in a catalog with several points to compare with: they are those since the chosen one. */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../support/dom';
import { $, $$, bootManager, entry, managerConfigScript } from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    dev: false,
    review: true,
    reviews: { 'v1-0': 'review-v1-0.json' },
    compare: [
      { url: 'https://main.example', title: 'main' },
      { url: 'https://v1.example', title: 'v1.0' },
      { url: 'https://old.example', title: 'old' },
    ],
  }),
);

const list = (since: string, modified: string[], added: string[]): Record<string, unknown> => ({
  since,
  new: added,
  modified,
  affected: [],
  shared: [],
  unreachable: [],
});
/** Since the release, more changed than since main. */
const LISTS: Record<string, Record<string, unknown>> = {
  'review.json': list('origin/main', ['button--primary'], []),
  'review-v1-0.json': list('v1.0', ['button--primary', 'button--secondary'], ['card--basic']),
};
const asked: string[] = [];

beforeAll(async () => {
  await bootManager({
    url: '/?path=/review/',
    entries: [entry('Button', 'Primary'), entry('Button', 'Secondary'), entry('Card', 'Basic')],
    fetchOther: (url) => {
      const file = Object.keys(LISTS).find((name) => url.endsWith(name));
      if (file === undefined) return undefined;
      asked.push(file);
      return Response.json(LISTS[file]);
    },
  });
  await waitFor(() => $('.soroe-grid h1').textContent.startsWith('Changed'));
  await chooseStories();
});

/** A cell for each story, instead of one for each component. */
async function chooseStories(): Promise<void> {
  $$('.soroe-grid-choices label')
    .find((l) => l.textContent === 'Stories')
    ?.querySelector('input')
    ?.click();
  await flush();
}
const cells = (): string[] =>
  $$('.soroe-grid-cell').map(
    (cell) =>
      `${cell.querySelector('a')?.textContent ?? ''}: ${cell.querySelector('.soroe-grid-change')?.textContent ?? ''}`,
  );
const since = (): string => $('.soroe-since').textContent;
const points = (): HTMLElement => {
  const found = $$('.soroe-grid button').find(
    (b) => b.getAttribute('aria-label')?.startsWith('Compare with') === true,
  );
  if (found === undefined) throw new Error('no list of points');
  return found;
};
const choose = async (value: string): Promise<void> => {
  points().click();
  await flush();
  $$('[role="listbox"] [role="option"]')
    .find((o) => o.dataset['value'] === value)
    ?.click();
  await flush();
};

test('opens with the list of the first point, and loads no other', () => {
  expect(since()).toContain('What changed since origin/main.');
  expect(cells()).toEqual(['Primary: Modified']);
  expect(points().getAttribute('aria-label')).toBe('Compare with: main');
  expect(asked).toEqual(['review.json']);
});

test('another point shows what changed since it, and is named in the address', async () => {
  await choose('v1-0');
  await waitFor(() => since().includes('since v1.0'));
  expect(cells()).toEqual(['Primary: Modified', 'Secondary: Modified', 'Basic: New']);
  expect(asked).toEqual(['review.json', 'review-v1-0.json']);
  expect(location.search).toContain('compareWith=v1-0');
});

test('going back from a story keeps the point, and another one can be chosen', async () => {
  $('.soroe-grid-name').click();
  await flush();
  expect(location.search).toContain('compareWith=v1-0');
  expect(location.search).toContain('compare=');
  $('.soroe-review-back').click();
  await flush();
  expect(cells()).toHaveLength(3);
  await choose('main');
  await waitFor(() => since().includes('since origin/main'));
  expect(cells()).toHaveLength(1);
  expect(location.search).not.toContain('compareWith');
});

test('a point without a list says so and how to get one, instead of the changes since another point', async () => {
  await choose('old');
  await flush();
  expect(since()).toContain(
    'No list of changed stories was built for “old”. To get one, give the catalog the git ref it was built from: ref in compare, or one more --review.',
  );
  expect(cells()).toEqual([]);
  // What the page says is enough
  expect($('.soroe-grid').textContent).not.toContain('No stories to show');
  expect(points().getAttribute('aria-label')).toBe('Compare with: old');
  // The other points are still a choice away
  await choose('v1-0');
  await flush();
  expect(cells()).toHaveLength(3);
  // Each file was asked for once
  expect(asked).toEqual(['review.json', 'review-v1-0.json']);
});

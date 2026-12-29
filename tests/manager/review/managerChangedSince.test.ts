/** The review page of a catalog with several points to compare with: the list is of the chosen one. */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { $, $$, bootManager, entry, managerConfigScript } from '../../managerBoot';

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
  await waitFor(() => $$('.soroe-review-card').length > 0);
});

const texts = (sel: string): (string | null)[] => $$(sel).map((e) => e.textContent);
const points = (): HTMLElement => {
  const found = $$('.soroe-review button').find(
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
/** The stories the sidebar marks as changed. */
const marked = (): string => $('.soroe-review-entry').textContent.replace('List of changes · ', '');

test('opens with the list of the first point, and loads no other', () => {
  expect($('.soroe-review-summary').textContent).toContain('What changed since origin/main.');
  expect(texts('.soroe-review-collection h2')).toEqual(['Modified stories']);
  expect(points().getAttribute('aria-label')).toBe('Compare with: main');
  expect(asked).toEqual(['review.json']);
  expect(marked()).toBe('1');
});

test('another point shows what changed since it, and is named in the address', async () => {
  await choose('v1-0');
  await waitFor(() => $('.soroe-review-summary').textContent.includes('v1.0'));
  expect($('.soroe-review-summary').textContent).toContain('What changed since v1.0.');
  expect(texts('.soroe-review-collection h2')).toEqual(['New stories', 'Modified stories']);
  expect($$('.soroe-review-card')).toHaveLength(3);
  expect(asked).toEqual(['review.json', 'review-v1-0.json']);
  expect(location.search).toContain('compareWith=v1-0');
  expect(marked()).toBe('3');
});

test('going back from a story keeps the point, and another one can be chosen', async () => {
  $$('.soroe-review-card')[0]?.click();
  await flush();
  expect(location.search).toContain('compareWith=v1-0');
  expect(location.search).toContain('compare=');
  $('.soroe-review-back').click();
  await flush();
  expect($('.soroe-review-meta').textContent).toBe('Showing 3 stories for quick review');
  await choose('main');
  await waitFor(() => $('.soroe-review-summary').textContent.includes('origin/main'));
  expect($('.soroe-review-meta').textContent).toBe('Showing 1 story for quick review');
  expect(location.search).not.toContain('compareWith');
  expect(marked()).toBe('1');
});

test('a point without a list says so and how to get one, instead of the changes since another point', async () => {
  await choose('old');
  await flush();
  expect($('.soroe-review-summary').textContent).toBe(
    'No list of changed stories was built for “old”. To get one, give the catalog the git ref it was built from: ref in compare, or one more --review.',
  );
  expect($$('.soroe-review-card')).toHaveLength(0);
  expect(marked()).toBe('List of changes');
  expect(points().getAttribute('aria-label')).toBe('Compare with: old');
  // The other points are still a choice away
  await choose('v1-0');
  await flush();
  expect($$('.soroe-review-card')).toHaveLength(3);
  expect(marked()).toBe('3');
  // Each file was asked for once
  expect(asked).toEqual(['review.json', 'review-v1-0.json']);
});

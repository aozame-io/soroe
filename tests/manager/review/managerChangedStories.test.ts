/** The review page of a catalog built with `--review`: what a branch changed. */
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

const LIST = {
  since: 'origin/main',
  new: ['card--basic'],
  modified: ['button--primary', 'button--secondary'],
  affected: [],
  shared: ['.soroe/tokens.css'],
  unreachable: ['src/unused.css'],
};

beforeAll(async () => {
  await bootManager({
    url: '/?path=/review/',
    entries: [
      entry('Button', 'Primary'),
      entry('Button', 'Secondary'),
      entry('Card', 'Basic'),
      entry('Card', 'Same'),
    ],
    fetchOther: (url) => (url.includes('review.json') ? Response.json(LIST) : undefined),
  });
  await waitFor(() => $$('.soroe-review-card').length > 0);
});

const texts = (sel: string): (string | null)[] => $$(sel).map((e) => e.textContent);

test('lists the changed stories, new ones first, without what only an agent has', () => {
  expect($('.soroe-review h1').textContent).toBe('Changed stories');
  expect(texts('.soroe-review-collection h2')).toEqual(['New stories', 'Modified stories']);
  expect($('.soroe-review-summary').textContent).toContain('What changed since origin/main.');
  expect(texts('.soroe-review-files li')).toEqual(['.soroe/tokens.css', 'src/unused.css']);
  expect($('.soroe-review-meta').textContent).toBe('Showing 3 stories for quick review');
  expect($('.soroe-review-entry').textContent).toBe('List of changes · 3');
  expect($$('.soroe-review-footer')).toHaveLength(0);
  expect(texts('.soroe-review button')).not.toContain('Dismiss');
});

const modeButton = (): HTMLElement => $('.soroe-sidebar [aria-label="Compare mode"]');
const inCompareMode = (): boolean => modeButton().getAttribute('aria-pressed') === 'true';
const listed = (): string[] =>
  $$('.soroe-sidebar-body .soroe-leaf').map((l) => l.dataset['id'] ?? '');
const openBranches = async (): Promise<void> => {
  $$('.soroe-branch').forEach((branch) => {
    if (branch.closest('li')?.getAttribute('aria-expanded') === 'false') branch.click();
  });
  await flush();
};
const chooseListed = async (name: string): Promise<void> => {
  $$('.soroe-changes label')
    .find((l) => l.textContent === name)
    ?.querySelector('input')
    ?.click();
  await flush();
};

test('a link to the list opens the compare mode, with only the changed stories in the sidebar', async () => {
  expect(inCompareMode()).toBe(true);
  await openBranches();
  expect(listed().toSorted()).toEqual(['button--primary', 'button--secondary', 'card--basic']);
  await chooseListed('All');
  await openBranches();
  expect(listed()).toContain('card--same');
  await chooseListed('Changed only');
  expect(listed()).not.toContain('card--same');
});

test('a preview that takes the focus does not move the page', () => {
  const page = $('.soroe-review').parentElement;
  const frame = $('.soroe-review-frame iframe');
  if (page === null) throw new Error('the page is not shown');
  const scrollTo = (top: number): void => {
    page.scrollTop = top;
    page.dispatchEvent(new Event('scroll'));
  };
  scrollTo(40);
  frame.focus();
  scrollTo(900);
  expect(page.scrollTop).toBe(40);
  expect(document.activeElement).not.toBe(frame);
  scrollTo(0);
  expect(page.scrollTop).toBe(0);
});

test('a story opens in the comparison, and going back shows the same list', async () => {
  const cards = texts('.soroe-review-cell');
  $$('.soroe-review-card')[1]?.click();
  await flush();
  expect(path()).toBe('/story/button--primary');
  expect(location.search).toContain('compare=slider');
  $('.soroe-review-bar [aria-label="Next story"]').click();
  await flush();
  expect(path()).toBe('/story/button--secondary');
  $('.soroe-review-back').click();
  await flush();
  expect(texts('.soroe-review-cell')).toEqual(cards);
});

test('a story chosen in the sidebar has the bar, too, which counts nothing', async () => {
  $('.soroe-leaf[data-id="button--secondary"]').click();
  await flush();
  expect($('.soroe-review-bar').hidden).toBe(false);
  // The last of the list
  expect($('.soroe-review-bar [aria-label="Next story"]')).toHaveProperty('disabled', true);
  expect(document.querySelector('.soroe-review-progress')).toBeNull();
  expect($('.soroe-review-bar').textContent).not.toMatch(/\d/u);
});

test('the mode button goes back to usual browsing: every story, and nothing of the comparison', async () => {
  modeButton().click();
  await flush();
  expect(inCompareMode()).toBe(false);
  expect(path()).toBe('/story/button--secondary');
  expect(location.search).not.toContain('compare');
  expect(location.search).not.toContain('statuses');
  expect(listed()).toContain('card--same');
  ['.soroe-review-bar', '.soroe-review-entry', '.soroe-changes', '.soroe-bar'].forEach((part) => {
    expect($(part).hidden).toBe(true);
  });
});

test('and into the mode: a changed story is compared where it is, from another one the list opens', async () => {
  modeButton().click();
  await flush();
  expect(path()).toBe('/story/button--secondary');
  expect(location.search).toContain('compare=slider');
  modeButton().click();
  await flush();
  $('.soroe-leaf[data-id="card--same"]').click();
  await flush();
  modeButton().click();
  await flush();
  expect(path()).toBe('/review/');
  expect(inCompareMode()).toBe(true);
  // Closing the list is the way out, too
  $('.soroe-review-header [aria-label="Stop comparing"]').click();
  await flush();
  expect(path()).toBe('/story/card--same');
  expect(inCompareMode()).toBe(false);
});

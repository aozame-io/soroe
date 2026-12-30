/** A catalog built with `--review`: what a branch changed, on the grid page and in the compare mode. */
import { beforeAll, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../support/dom';
import { $, $$, bootManager, entry, managerConfigScript, path } from '../../support/managerBoot';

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
  await waitFor(() => $('.soroe-grid h1').textContent.startsWith('Changed'));
});

const cells = (): string[] =>
  $$('.soroe-grid-cell').map(
    (cell) =>
      `${cell.querySelector('a')?.textContent ?? ''}: ${cell.querySelector('.soroe-grid-change')?.textContent ?? ''}`,
  );
const files = (): (string | null)[] => $$('.soroe-files li').map((e) => e.textContent);
const only = (): HTMLInputElement => {
  const input = $('.soroe-grid-only input');
  if (!(input instanceof HTMLInputElement)) throw new Error('no switch');
  return input;
};
const pressGrid = async (): Promise<void> => {
  $('.soroe-sidebar [aria-label="Show all components in a grid"]').click();
  await flush();
};

test('the short address opens the grid with only what changed', () => {
  expect(path()).toBe('/grid/');
  expect($('.soroe-grid h1').textContent).toBe('Changed components');
  expect(only().checked).toBe(true);
  expect(cells()).toEqual(['Button: Modified', 'Card: Modified']);
  expect($('.soroe-since').textContent).toBe('What changed since origin/main.');
  expect(files()).toEqual(['.soroe/tokens.css', 'src/unused.css']);
  // The address after that opens the same again
  expect(location.search).toContain('statuses=modified;new;related');
  expect(location.search).toContain('compare=slider');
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

test('that address opens the compare mode, with only the changed stories in the sidebar', async () => {
  expect(inCompareMode()).toBe(true);
  await openBranches();
  expect(listed().toSorted()).toEqual(['button--primary', 'button--secondary', 'card--basic']);
  await chooseListed('All');
  await openBranches();
  expect(listed()).toContain('card--same');
  await chooseListed('Changed only');
  expect(listed()).not.toContain('card--same');
});

test('the switch shows every component, and still says which ones changed', async () => {
  only().click();
  await flush();
  expect($('.soroe-grid h1').textContent).toBe('All components');
  expect(cells()).toEqual(['Button: Modified', 'Card: Modified']);
  expect(listed()).toContain('card--same');
  expect($$('.soroe-since')).toHaveLength(0);
  only().click();
  await flush();
  expect(listed()).not.toContain('card--same');
});

test('the list of names says how each one changed, too', async () => {
  const choose = async (name: string): Promise<void> => {
    $$('.soroe-grid-choices label')
      .find((l) => l.textContent === name)
      ?.querySelector('input')
      ?.click();
    await flush();
  };
  await choose('List');
  expect($$('.soroe-grid-row').map((row) => row.textContent)).toEqual([
    'ButtonModified',
    'CardModified',
  ]);
  await choose('Cards');
});

test('a component opens with the story that changed, in the comparison, and the bar leads back', async () => {
  $('.soroe-grid-name').click();
  await flush();
  expect(path()).toBe('/story/button--primary');
  expect(location.search).toContain('compare=slider');
  $('.soroe-review-bar [aria-label="Next story"]').click();
  await flush();
  expect(path()).toBe('/story/button--secondary');
  // A new one has nothing to compare with, so it comes after those that were modified
  $('.soroe-review-bar [aria-label="Next story"]').click();
  await flush();
  expect(path()).toBe('/story/card--basic');
  expect($('.soroe-review-bar [aria-label="Next story"]')).toHaveProperty('disabled', true);
  $('.soroe-review-back').click();
  await flush();
  expect(path()).toBe('/grid/');
  expect(cells()).toHaveLength(2);
});

test('a story chosen in the sidebar has the bar, too, which counts nothing', async () => {
  $('.soroe-leaf[data-id="button--secondary"]').click();
  await flush();
  expect($('.soroe-review-bar').hidden).toBe(false);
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
  ['.soroe-review-bar', '.soroe-changes', '.soroe-bar'].forEach((part) => {
    expect($(part).hidden).toBe(true);
  });
});

test('and into the mode: a changed story is compared where it is, from another one the first change opens', async () => {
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
  expect(path()).toBe('/story/button--primary');
  expect(inCompareMode()).toBe(true);
});

test('on the grid, the mode button stays there and narrows it', async () => {
  modeButton().click();
  await pressGrid();
  expect(cells()).toEqual(['Button: ', 'Card: ']);
  expect(only().checked).toBe(false);
  modeButton().click();
  await flush();
  expect(path()).toBe('/grid/');
  expect(only().checked).toBe(true);
  modeButton().click();
  await flush();
  expect(path()).toBe('/grid/');
  expect(only().checked).toBe(false);
  expect(location.search).not.toContain('compare');
});

test('the switch of the grid leads into the mode, too', async () => {
  only().click();
  await flush();
  expect(inCompareMode()).toBe(true);
  expect(listed()).not.toContain('card--same');
});

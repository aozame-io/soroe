/** The review page of a catalog built with `--review`: what a branch changed, and what was seen. */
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
  head: 'abc',
  new: ['card--basic'],
  modified: ['button--primary', 'button--secondary'],
  affected: [],
  shared: ['.soroe/tokens.css'],
  unreachable: ['src/unused.css'],
};

beforeAll(async () => {
  // Marks of another commit do not count
  localStorage.setItem('soroe:reviewSeen', '{"head":"old","ids":["button--primary"]}');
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
  expect($('.soroe-review-meta').textContent).toBe('0 of 3 seen');
  expect($('.soroe-review-entry').textContent).toBe('Review · 3');
  expect($$('.soroe-review-footer')).toHaveLength(0);
  expect(texts('.soroe-review button')).not.toContain('Dismiss');
});

test('the sidebar offers to show the changed stories only', () => {
  const button = $$('button').find((b) => b.outerHTML.includes('Show new and modified stories'));
  expect(button).toBeDefined();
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

test('a story opens in the comparison, and counts as seen', async () => {
  $$('.soroe-review-card')[1]?.click();
  await flush();
  expect(path()).toBe('/story/button--primary');
  expect(location.search).toContain('compare=slider');
  $('.soroe-review-bar [aria-label="Next story"]').click();
  await flush();
  $('.soroe-review-back').click();
  await flush();
  expect($('.soroe-review-meta').textContent).toBe('2 of 3 seen');
  expect($$('.soroe-review-seen')).toHaveLength(2);
  expect(localStorage.getItem('soroe:reviewSeen')).toBe(
    '{"head":"abc","since":"origin/main","ids":["button--primary","button--secondary"]}',
  );
});

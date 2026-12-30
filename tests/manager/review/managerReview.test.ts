/** The review page, the sidebar button and the bar over a story opened from the review. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { deliver, flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  devMessage,
  entry,
  managerConfigScript,
  path,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

const review = (title: string, extra: Record<string, unknown> = {}) => ({
  title,
  description: 'New **primary** color for `Button`, checked _in context_.',
  changedFiles: ['src/Button.tsx'],
  collections: [
    {
      title: 'Buttons',
      rationale: 'The changed component.',
      storyIds: ['button--primary', 'button--secondary'],
    },
    { title: 'Cards', rationale: 'Cards use the button.', storyIds: ['card--basic'] },
  ],
  createdAt: Date.now(),
  ...extra,
});

let server: { current: unknown; pending: unknown } = { current: review('Buttons'), pending: null };
const posted: string[] = [];
let booted: Boot;

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/review/&globals=locale:ja-JP',
    entries: [entry('Button', 'Primary'), entry('Button', 'Secondary'), entry('Card', 'Basic')],
    fetchOther: (url, init) => {
      if (!url.includes('__soroe/review')) return undefined;
      if (init?.method === 'POST') {
        posted.push(url.slice(url.indexOf('__soroe/review')));
        if (url.endsWith('/accept')) server = { current: server.pending, pending: null };
        if (url.endsWith('/dismiss')) server = { current: null, pending: null };
      }
      return Response.json(server);
    },
  });
  await flush();
});

const cards = (): HTMLElement[] => $$('.soroe-review-grid > button');
const bar = (): HTMLElement => $('.soroe-review-bar');

describe('the review page', () => {
  test('shows the review with live previews named from the index', () => {
    expect($('#app').classList.contains('is-page')).toBe(true);
    expect($('.soroe-review h1').textContent).toBe('Buttons');
    expect($('.soroe-review-meta').textContent).toBe(
      'Showing 3 stories for quick review • just now',
    );
    expect($('.soroe-review-summary').innerHTML).toBe(
      '<strong>Summary: </strong>New <strong>primary</strong> color for <code>Button</code>, checked <em>in context</em>.',
    );
    expect($$('.soroe-review-collection h2').map((e) => e.textContent)).toEqual([
      'Buttons',
      'Cards',
    ]);
    const wordsOf = (card: HTMLElement): (string | null)[] =>
      Array.from(card.lastElementChild?.children ?? [], (line) => line.textContent);
    expect(cards().map(wordsOf)).toEqual([
      ['Button', 'Primary'],
      ['Button', 'Secondary'],
      ['Card', 'Basic'],
    ]);
    expect($('.soroe-review-entry').textContent).toBe('Review · 3');
    expect($('.soroe-review-footer').textContent).toContain('the 3 stories most relevant');
  });

  test('shows the previews in the language of the catalog, once it is known', async () => {
    const frames = () => $$('.soroe-review-frame iframe').map((f) => f.getAttribute('src'));
    expect(frames()).toEqual([]);
    const initialGlobals = { locale: 'en-US', theme: 'light' };
    deliver({ type: 'previewReady', globalTypes: {}, initialGlobals }, booted.preview.win);
    await flush();
    expect(frames()).toEqual([
      'iframe.html?id=button--primary&viewMode=story&globals=locale:ja-JP',
      'iframe.html?id=button--secondary&viewMode=story&globals=locale:ja-JP',
      'iframe.html?id=card--basic&viewMode=story&globals=locale:ja-JP',
    ]);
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

  test('a group collapses', async () => {
    const toggle = $('.soroe-review-collection .soroe-toolbar-tool');
    toggle.click();
    await flush();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect($('.soroe-review-collection').classList.contains('is-collapsed')).toBe(true);
    toggle.click();
    await flush();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });
});

describe('a story opened from the review', () => {
  test('gets a bar to step through the review and go back', async () => {
    cards()[1]?.click();
    await flush();
    expect(path()).toBe('/story/button--secondary');
    expect(bar().hidden).toBe(false);
    expect($('.soroe-review-bar-title').textContent).toBe('Button / Secondary');
    expect($('.soroe-review-progress').textContent).toBe('2 of 3');
    $('.soroe-review-bar [aria-label="Next story"]').click();
    await flush();
    expect(path()).toBe('/story/card--basic');
    expect($('.soroe-review-bar [aria-label="Next story"]').hasAttribute('disabled')).toBe(true);
    $('.soroe-review-bar [aria-label="Previous story"]').click();
    await flush();
    expect(path()).toBe('/story/button--secondary');
    $('.soroe-review-back').click();
    await flush();
    expect(path()).toBe('/review/');
    expect(bar().hidden).toBe(true);
  });

  test('"Exit review" keeps the story and drops the bar', async () => {
    cards()[0]?.click();
    await flush();
    $('.soroe-review-bar .soroe-button-btn:last-child').click();
    expect(path()).toBe('/story/button--primary');
    expect(bar().hidden).toBe(true);
  });

  test('the sidebar button opens the review again', async () => {
    $('.soroe-review-entry').click();
    await flush();
    expect(path()).toBe('/review/');
    expect($('.soroe-review-entry').classList.contains('is-active')).toBe(true);
  });
});

describe('the dev server pushes changes', () => {
  test('a newer review waits behind a banner until taken', async () => {
    server = { current: server.current, pending: review('Cards only') };
    await devMessage({ type: 'review', review: server });
    expect($('.soroe-review-banner').textContent).toBe('A new review is available.Update');
    $('.soroe-review-banner button').click();
    await flush();
    expect(posted).toEqual(['__soroe/review/accept']);
    expect($('.soroe-review h1').textContent).toBe('Cards only');
  });

  test('a stale review offers a prompt to refresh it', async () => {
    server = { current: review('Cards only', { stale: true }), pending: null };
    await devMessage({ type: 'review', review: server });
    expect($('.soroe-review-banner.is-stale').textContent).toContain(
      'Code changes detected. This review may be stale.',
    );
    // not a review: ignored
    await devMessage({ type: 'review', review: 'nope' });
    expect($('.soroe-review h1').textContent).toBe('Cards only');
  });

  test('dismissing it leaves the page waiting for the next one', async () => {
    $('.soroe-review-header .soroe-button-btn').click();
    await flush();
    expect(posted.at(-1)).toBe('__soroe/review/dismiss');
    expect(path()).toBe('/story/button--primary');
    expect($('.soroe-review-entry').hidden).toBe(true);
    $('.soroe-review-entry').click();
    await flush();
    expect($('.soroe-review-waiting').textContent).toBe(
      'Waiting for the agent to display a review…',
    );
  });

  test('a review that is only pending shows its banner on the empty page', async () => {
    server = { current: null, pending: review('Later') };
    await devMessage({ type: 'review', review: server });
    expect($('.soroe-review.is-empty .soroe-review-banner').textContent).toContain(
      'A new review is available.',
    );
    expect($('.soroe-review-entry').textContent).toBe('Review');
  });
});

describe('helpers', () => {
  test('inline Markdown keeps the rest as text', async () => {
    const { InlineMarkdown } = await import('../../../src/ui/manager/inlineMarkdown');
    const { jsx, render } = await import('#preact');
    const div = document.createElement('div');
    render(jsx(InlineMarkdown, { text: 'plain' }), div);
    expect(div.innerHTML).toBe('plain');
  });

  test('how long ago', async () => {
    const { ago } = await import('../../../src/ui/manager/relativeTime');
    const now = 10 * 86_400_000;
    expect(ago(undefined, now)).toBe('');
    expect(ago(now - 59_000, now)).toBe('just now');
    expect(ago(now - 60_000, now)).toBe('1m ago');
    expect(ago(now - 5 * 60_000, now)).toBe('5m ago');
    expect(ago(now - 3 * 3_600_000, now)).toBe('3h ago');
    expect(ago(now - 86_400_000, now)).toBe('1d ago');
    expect(ago(now - 2 * 86_400_000, now)).toBe('2d ago');
  });
});

/** `?path=/docs/…` links on docs pages open in the manager, as in Storybook. */
import { beforeEach, describe, expect, test } from 'bun:test';

import { followCatalogLinks } from '../../src/ui/preview/docsLinks';
import { setupDom } from '../support/dom';

setupDom();

let asked: string[] = [];
let embedded = true;

/** Clicks the link and says whether the browser was kept from following it. */
function click(html: string, type = 'click', init: MouseEventInit = {}): boolean {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.replaceChildren(root);
  followCatalogLinks(root, ({ id }) => void asked.push(id), embedded);
  // the page itself must not leave the test
  const kept: boolean[] = [];
  document.body.addEventListener(
    type,
    (e) => {
      kept.push(e.defaultPrevented);
      e.preventDefault();
    },
    { once: true },
  );
  const target = root.querySelector('b') ?? root.querySelector('a');
  target?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
  return kept[0] === true;
}
const href = (): string | null | undefined => document.querySelector('a')?.getAttribute('href');

beforeEach(() => {
  asked = [];
  embedded = true;
});

describe('links on docs pages', () => {
  test.each([
    ['?path=/docs/guides-start--docs', 'guides-start--docs'],
    ['./?path=/story/button--primary', 'button--primary'],
    ['/?path=/docs/button--docs', 'button--docs'],
    ['?path=/docs/%E9%83%A8%E5%93%81--docs', '部品--docs'],
    ['?globals=theme:dark&path=/docs/button--docs', 'button--docs'],
  ])('%s asks the manager for %s', (url, id) => {
    expect(click(`<a href="${url}">to <b>it</b></a>`)).toBe(true);
    expect(asked).toEqual([id]);
  });

  test.each([
    'https://example.com/?path=/docs/a--docs',
    '#section',
    'guide.html',
    '?path=/settings/about',
  ])('%s is left to the browser', (url) => {
    expect(click(`<a href="${url}">x</a>`)).toBe(false);
    expect(asked).toEqual([]);
  });

  test('a link inside a story is the story’s own', () => {
    const url = '?path=/docs/a--docs';
    expect(click(`<div class="docs-story"><a href="${url}">x</a></div>`)).toBe(false);
    expect([asked, href()]).toEqual([[], url]);
  });

  test('a new tab opens the manager’s address, not the iframe’s', () => {
    const link = '<a href="?path=/docs/a--docs">x</a>';
    expect(click(link, 'click', { ctrlKey: true })).toBe(false);
    expect(href()).toBe('./?path=/docs/a--docs');
    click(link, 'auxclick', { button: 1 });
    expect(href()).toBe('./?path=/docs/a--docs');
    expect(click(link.replace('<a', '<a target="_blank"'))).toBe(false);
    expect(asked).toEqual([]);
  });

  test('a link to the whole window keeps what the address says beside the page', () => {
    const link = '<a target="_top" href="?path=/story/a--b&compare=slider">x</a>';
    expect(click(link)).toBe(false);
    expect([asked, href()]).toEqual([[], './?path=/story/a--b&compare=slider']);
    expect(click(link.replace('_top', '_self'))).toBe(true);
  });

  test('without the manager around it, the page goes to the manager’s address', () => {
    embedded = false;
    expect(click('<a href="?path=/docs/a--docs">x</a>')).toBe(false);
    expect(asked).toEqual([]);
    expect(href()).toBe('./?path=/docs/a--docs');
  });
});

/** Where a search result leads on a docs page. */
import { beforeEach, expect, spyOn, test } from 'bun:test';

import { setupDom } from '../support/dom';

setupDom('<div id="docs-root"></div>');

let scrolled: Element[] = [];
const marks = new Map<string, Range[]>();

beforeEach(() => {
  scrolled = [];
  marks.clear();
  spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function record(this: Element) {
    scrolled.push(this);
  });
  Object.defineProperty(globalThis, 'CSS', { configurable: true, value: { highlights: marks } });
  Object.defineProperty(globalThis, 'Highlight', {
    configurable: true,
    value: class extends Array<Range> {},
  });
  Object.defineProperty(document, 'adoptedStyleSheets', { configurable: true, value: [] });
});

async function open(html: string, words: string[], under = ''): Promise<string[]> {
  const root = document.querySelector('#docs-root');
  if (root === null) throw new Error('no page');
  const { revealing } = await import('../../src/ui/preview/reveal');
  const select = revealing({
    select: async () => {
      root.innerHTML = html;
    },
  });
  await select({
    type: 'selectStory',
    id: 'a--docs',
    viewMode: 'docs',
    reveal: { id: 'a--docs', words, under },
  });
  return [...(marks.get('soroe-search') ?? [])].map((r) => r.toString());
}

test('marks every place, and scrolls to the first one under the heading', async () => {
  const page =
    '<h1>Colors</h1><p id="a">Red</p><h2>For  Ｄanger</h2><p id="b">not blue</p><p id="c">RED red</p>';
  expect(await open(page, ['red'], 'for danger')).toEqual(['Red', 'RED', 'red']);
  expect(scrolled.map((el) => el.id)).toEqual(['c']);
  scrolled = [];
  await open(page, ['red']);
  expect(scrolled.map((el) => el.id)).toEqual(['a']);
});

test('a prop is found by its name in the table', async () => {
  const page =
    '<p>size</p><table><tr><td><code id="x">size</code>*</td><td>How big</td></tr></table>';
  await open(page, ['size'], 'size');
  expect(scrolled.map((el) => el.id)).toEqual(['x']);
});

test('stories on the page, closed code and hidden parts are left out', async () => {
  const page =
    '<div class="docs-story">red</div><details><summary>Code</summary><pre>red</pre></details><p hidden>red</p><h2 id="h">Tones</h2>';
  expect(await open(page, ['red'], 'Tones')).toEqual([]);
  expect(scrolled.map((el) => el.id)).toEqual(['h']);
});

test('nothing found: the page stays at its top', async () => {
  expect(await open('<p>blue</p>', ['red'], 'Gone')).toEqual([]);
  expect(scrolled).toEqual([]);
});

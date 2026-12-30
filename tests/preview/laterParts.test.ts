/** What the canvas reads only when it is needed: the highlights, and what draws docs pages. */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import { HIGHLIGHT, REMOVE_HIGHLIGHT, RESET_HIGHLIGHT } from '../../src/highlightApi';
import type { StoryContext } from '../../src/shared/types';
import { cleanupRendered, dispatch, storyRendered } from '../../src/story/run/hub';
import { opensDocs, prepareDocs } from '../../src/ui/preview/docsEarly';
import { listenForHighlights } from '../../src/ui/preview/highlight/highlightsLater';
import { flush, setupDom } from '../support/dom';

setupDom('<div id="storybook-root"><button class="a">A</button><button class="b">B</button></div>');

const shown = (): string[] =>
  [...document.querySelectorAll<HTMLElement>('[data-highlight-id]')].map(
    (el) => el.dataset['highlightId'] ?? '',
  );
const highlight = (id: string, selector = '.a'): void => {
  dispatch(HIGHLIGHT, [{ id, selectors: [selector] }]);
};

beforeAll(async () => {
  await storyRendered({ parameters: {}, globals: {} } as unknown as StoryContext);
});
afterEach(() => {
  dispatch(RESET_HIGHLIGHT, []);
});

test('highlights asked for before they are read are drawn, in order; those of the last story are not', async () => {
  listenForHighlights();
  highlight('last-story');
  await cleanupRendered();
  highlight('removed', '.b');
  highlight('kept');
  dispatch(REMOVE_HIGHLIGHT, ['removed']);
  expect(shown()).toEqual([]);
  await import('../../src/ui/preview/highlight/highlights');
  await flush();
  expect(shown()).toEqual(['kept']);
  // From here on they are drawn at once, and only once
  dispatch(REMOVE_HIGHLIGHT, ['kept']);
  expect(shown()).toEqual([]);
  highlight('next');
  expect(shown()).toEqual(['next']);
});

test('the address of a docs page is known before the manager says which page to show', async () => {
  expect(opensDocs({ viewMode: 'docs' })).toBe(true);
  expect(opensDocs({ viewMode: 'story' })).toBe(false);
  history.replaceState(null, '', '?path=/docs/button--docs');
  expect(opensDocs({})).toBe(true);
  history.replaceState(null, '', '?path=/story/button--docs');
  expect(opensDocs({})).toBe(false);
  // Asking early changes nothing on the page
  const page = document.body.innerHTML;
  await prepareDocs();
  expect(document.body.innerHTML).toBe(page);
});

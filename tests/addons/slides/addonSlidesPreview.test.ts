/** @soroe/addon-slides in the canvas (happy-dom): which pages become decks, and when a deck is let go. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import type { IndexEntry, StoryContext } from '../../../src/shared/types';
import { runDocsHooks, runStoryHooks } from '../../../src/story/run/hub';
import { setupDom } from '../../support/dom';

setupDom();

beforeAll(async () => {
  await import('../../../packages/addon-slides/src/preview');
});

const PAGE =
  '<div id="docs-root"><article><h1>One</h1><hr><h2>Two</h2></article></div><div id="storybook-root"></div>';

beforeEach(() => {
  sessionStorage.clear();
  document.body.innerHTML = PAGE;
});

const page = (importPath: string): IndexEntry => ({
  id: 'talk--docs',
  title: 'Talk',
  name: 'Docs',
  exportName: '',
  importPath,
  type: 'docs',
  tags: [],
});

const bars = (): number => document.querySelectorAll('[role="group"]').length;
/** The deck's code is loaded when it is first needed: this waits for the same load, however long it takes. */
const settled = async (): Promise<void> => {
  await import('../../../packages/addon-slides/src/deck');
  await Bun.sleep(0);
};
const arrow = (): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    bubbles: true,
    cancelable: true,
  });
  document.body.dispatchEvent(event);
  return event;
};

test('should show a page named *.slides.mdx as a deck, and no other page', async () => {
  runDocsHooks(page('./src/Guide.mdx'), {});
  await settled();
  expect(bars()).toBe(0);
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  await settled();
  expect(bars()).toBe(1);
});

test('should not stack two decks when the page is drawn again', async () => {
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  await settled();
  expect(bars()).toBe(1);
});

test('should not make a deck of the page that was opened while the code of the deck came', async () => {
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  runDocsHooks(page('./src/Guide.mdx'), {});
  await settled();
  expect(bars()).toBe(0);
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  await runStoryHooks('rendered', {} as StoryContext);
  await settled();
  expect(bars()).toBe(0);
});

test('should let go of the keys when a story is opened', async () => {
  runDocsHooks(page('./src/Talk.slides.mdx'), {});
  await settled();
  expect(arrow().defaultPrevented).toBe(true);
  await runStoryHooks('rendered', {} as StoryContext);
  expect(bars()).toBe(0);
  expect(arrow().defaultPrevented).toBe(false);
});

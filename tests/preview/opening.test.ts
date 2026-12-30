/** While the files of a docs page are on their way, the entry before stays on the page (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type { ToManager } from '../../src/shared/channel/channel';
import type { IndexEntry, RendererModule } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import type { Controller } from '../../src/ui/preview/controller';
import { flush, setupDom } from '../support/dom';

setupDom(
  '<div id="storybook-root"></div><div id="docs-root" hidden></div><div id="error-display" hidden><h1></h1><p id="error-hint"></p><pre id="error-message"></pre><pre id="error-stack"></pre></div>',
);

const entry = (id: string, over: Partial<IndexEntry> = {}): IndexEntry => ({
  id,
  title: 'Button',
  name: 'One',
  type: 'story',
  importPath: './Button.stories.ts',
  exportName: 'One',
  tags: ['dev', 'test'],
  ...over,
});
const entries = {
  'button--one': entry('button--one'),
  'guide--docs': entry('guide--docs', {
    title: 'Guide',
    name: 'Docs',
    type: 'docs',
    importPath: './Guide.mdx',
  }),
};
const renderer: RendererModule = {
  render: (storyFn, root) => {
    root.textContent = String(storyFn());
    return Promise.resolve();
  },
  unmount: (root) => {
    root.textContent = '';
  },
};

let page = Promise.withResolvers<CsfModule>();
const posts: ToManager[] = [];
let controller: Controller;
const root = (): string => document.querySelector('#storybook-root')?.textContent ?? '';
const docs = (): string => document.querySelector('#docs-root')?.textContent ?? '';

beforeAll(async () => {
  const { createController } = await import('../../src/ui/preview/controller');
  controller = createController({
    index: { v: 5, entries },
    renderer,
    preview: {},
    globals: {},
    load: (path) =>
      path === './Guide.mdx'
        ? page.promise
        : Promise.resolve({ default: { title: 'Button' }, One: { render: () => 'the button' } }),
    post: (msg) => {
      posts.push(msg);
    },
  });
  await controller.select('button--one', 'story');
});

test('the story stays until the page has come, also when the globals change meanwhile', async () => {
  const shown = controller.select('guide--docs', 'docs');
  await flush();
  expect(root()).toBe('the button');
  await controller.setGlobals({ theme: 'dark' });
  await flush();
  expect(root()).toBe('the button');
  page.resolve({ default: () => 'the guide' });
  await shown;
  expect(docs()).toContain('the guide');
  expect(root()).toBe('');
  expect(posts.at(-1)).toMatchObject({ type: 'docsRendered', id: 'guide--docs' });
});

test('a page that does not come gives its place to the error', async () => {
  await controller.select('button--one', 'story');
  page = Promise.withResolvers<CsfModule>();
  page.reject(new Error('no connection'));
  await controller.select('guide--docs', 'docs');
  expect(root()).toBe('');
  expect(posts.at(-1)).toMatchObject({ type: 'storyError', message: 'no connection' });
});

test('of two entries chosen in a row, only the last one is drawn', async () => {
  await controller.select('button--one', 'story');
  page = Promise.withResolvers<CsfModule>();
  const first = controller.select('guide--docs', 'docs');
  await controller.select('button--one', 'story');
  page.resolve({ default: () => 'the guide' });
  await first;
  expect(root()).toBe('the button');
  expect(docs()).toBe('');
});

/** Stories as parts of another one: `loadStory()` and `createElement()` of the preview API. */
import { expect, test } from 'bun:test';

import { createElement, loadStory, useRef } from '../../src/previewApi';
import type { Args, IndexEntry, RendererModule, StoryContext } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { hub } from '../../src/story/run/hub';
import { storyParts } from '../../src/ui/preview/embedded/storyParts';

function Tag(): null {
  return null;
}
const log: string[] = [];
const module: CsfModule = {
  default: {
    title: 'Parts/Tag',
    component: Tag,
    args: { text: 'New', size: 1 },
    argTypes: { tone: { mapping: { hot: '#f00' } } },
    parameters: { layout: 'centered', deep: { a: 1 } },
    decorators: [
      (Story: () => unknown) => {
        const times = useRef(0);
        times.current += 1;
        return { times: times.current, story: Story() };
      },
    ],
  },
  New: { name: 'Brand new', args: { size: 2 }, parameters: { deep: { b: 2 } } },
  Drawn: {
    globals: { theme: 'dark' },
    loaders: [() => Promise.resolve({ user: 'Ann' })],
    beforeEach: ({ title, args }: StoryContext) => {
      log.push(`before ${title} ${String(args['text'])}`);
      return () => {
        log.push('after');
      };
    },
    render: (args: Args, context: StoryContext) => ({
      text: args['text'] as unknown,
      loaded: context.loaded,
      title: context.title,
      id: context.id,
      theme: context.globals['theme'] as unknown,
    }),
  },
};
const entry = (id: string, exportName: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
  id,
  title: 'Parts/Tag',
  name: exportName,
  exportName,
  importPath: './tag.stories.ts',
  type: 'story',
  tags: [],
  ...more,
});
const entries = {
  'tag--new': entry('tag--new', 'New', { name: 'Brand new' }),
  'tag--drawn': entry('tag--drawn', 'Drawn'),
  'tag--docs': entry('tag--docs', 'Docs', { type: 'docs' }),
};
const renderer: RendererModule = {
  render: () => Promise.resolve(),
  unmount: () => undefined,
  jsx: true,
  defaultRender: (component, args) => ({ component, args }),
};
const parts = storyParts({ entries: () => entries, load: () => Promise.resolve(module), renderer });
const context = {
  id: 'home--screen',
  title: 'Pages/Home',
  parameters: { layout: 'fullscreen', deep: { z: 0 } },
  globals: { theme: 'light', locale: 'en' },
  loaded: { session: 'S' },
  args: {},
} as unknown as StoryContext;

test('a loaded story says what its file and its meta say together', async () => {
  const story = await parts.loadStory('tag--new', 'one');
  expect(story).toMatchObject({
    id: 'tag--new',
    title: 'Parts/Tag',
    name: 'Brand new',
    component: Tag,
    args: { text: 'New', size: 2 },
    parameters: { layout: 'centered', deep: { a: 1, b: 2 } },
    customRender: false,
    module,
  });
  expect(story?.argTypes['tone']?.mapping).toEqual({ hot: '#f00' });
  const drawn = await parts.loadStory('tag--drawn', 'x');
  expect(drawn?.customRender).toBe(true);
});

test('what is no story cannot be loaded', async () => {
  expect(await parts.loadStory('tag--docs', 'x')).toBeUndefined();
  expect(await parts.loadStory('nope--one', 'x')).toBeUndefined();
});

test('it is drawn with its decorators, the changes over its args, and mapped values', async () => {
  const story = await parts.loadStory('tag--new', 'two');
  expect(story?.render({ text: 'Sale', tone: 'hot' }, context)).toEqual({
    times: 1,
    story: { component: Tag, args: { text: 'Sale', size: 2, tone: '#f00' } },
  });
});

test('the hooks of two uses of a story are apart', async () => {
  const [a, b] = await Promise.all([
    parts.loadStory('tag--new', 'a'),
    parts.loadStory('tag--new', 'b'),
  ]);
  a?.render({}, context);
  expect(a?.render({}, context)).toMatchObject({ times: 2 });
  expect(b?.render({}, context)).toMatchObject({ times: 1 });
});

test('its loaders and beforeEach run with its own title and args; the id stays the one of the screen', async () => {
  const story = await parts.loadStory('tag--drawn', 'three');
  const prepared = await story?.prepare(context);
  expect(prepared?.loaded).toEqual({ user: 'Ann' });
  expect(log).toEqual(['before Parts/Tag New']);
  expect(story?.render({ text: 'Now' }, context, prepared?.loaded)).toEqual({
    times: 1,
    story: {
      text: 'Now',
      loaded: { session: 'S', user: 'Ann' },
      title: 'Parts/Tag',
      id: 'home--screen',
      // The globals of a story go over the ones of the screen
      theme: 'dark',
    },
  });
  await prepared?.cleanup();
  expect(log).toEqual(['before Parts/Tag New', 'after']);
});

test('elements are made by the renderer of the catalog, if it has JSX', () => {
  expect(parts.createElement('div', { id: 'a' })).toEqual({ component: 'div', args: { id: 'a' } });
  const plain = storyParts({
    entries: () => entries,
    load: () => Promise.resolve(module),
    renderer: { render: renderer.render, unmount: renderer.unmount },
  });
  expect(() => plain.createElement('div', {})).toThrow(
    'This needs a catalog drawn with React, Preact or hono/jsx.',
  );
});

test('the preview API reaches them through the runtime, and says so outside the canvas', async () => {
  const bridge = {
    post: () => undefined,
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [],
    storyUrl: (id: string) => id,
  };
  hub().bridge = bridge;
  expect(await loadStory('tag--new')).toBeUndefined();
  expect(() => createElement('div', {})).toThrow(
    'createElement() is only available in the canvas.',
  );
  hub().bridge = { ...bridge, parts };
  const story = await loadStory('tag--new');
  expect(story?.name).toBe('Brand new');
  expect(createElement('p', {})).toEqual({ component: 'p', args: {} });
  hub().bridge = undefined;
});

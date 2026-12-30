/**
 * Storybook 9+'s story lifecycle around play: `mount` in play, `afterEach`, `beforeAll`, the meta's
 * `play`, and the `play-fn` tag. The preview runtime is covered in clientPreview.test.ts.
 */
import { afterAll, describe, expect, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import { analyzeCsf } from '../../src/compile/indexer/indexer';
import type { StoryContext } from '../../src/shared/types';
// oxlint-disable-next-line import/no-namespace -- レンダラーはモジュールの名前空間のまま渡す（生成コードと同じ形）
import * as vanilla from '../../src/story/renderers/vanilla';
import { runAfterEach } from '../../src/story/run/afterEach';
import { runBeforeAll } from '../../src/story/run/beforeHooks';
import { prepareStory } from '../../src/story/run/compose';
import {
  createMounter,
  getUsedProps,
  mountDestructured,
  NoStoryMountedError,
} from '../../src/story/run/mountUtils';
import { composeStory } from '../../src/story/run/portable';
import { composeProjectAnnotations } from '../../src/story/run/projectAnnotations';
import { runStory } from '../../src/story/run/storyTest';

GlobalRegistrator.register();
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

type Ctx = StoryContext & { mount: (ui?: unknown) => Promise<unknown> };

describe('getUsedProps / mountDestructured (ported from Storybook)', () => {
  test('inline destructuring, renames, defaults and nesting', () => {
    expect(getUsedProps(({ mount, canvas }: Ctx & { canvas: unknown }) => [mount, canvas])).toEqual(
      ['mount', 'canvas'],
    );
    expect(
      getUsedProps(
        ({
          mount: m,
          args = {},
          parameters: { a, b },
        }: {
          mount: unknown;
          args?: object;
          parameters: { a: unknown; b: unknown };
        }): unknown[] => [m, args, a, b],
      ),
    ).toEqual(['mount', 'args', 'parameters']);
  });

  test('destructuring as the first statement of the body', () => {
    function play(context: Ctx): unknown {
      const { mount, args } = context;
      return [mount, args];
    }
    expect(getUsedProps(play)).toEqual(['mount', 'args']);
    expect(mountDestructured(play)).toBe(true);
  });

  test('no argument, a plain argument, or something else', () => {
    expect(getUsedProps(() => 1)).toEqual([]);
    expect(getUsedProps((context: Ctx) => context.mount)).toEqual([]);
    expect(getUsedProps(([first]: unknown[]) => first)).toEqual([]);
    expect(mountDestructured()).toBe(false);
    expect(mountDestructured(({ canvasElement }: Ctx) => canvasElement)).toBe(false);
  });
});

describe('prepareStory', () => {
  test('the meta play is the default, afterEach runs story → meta → preview', async () => {
    const order: string[] = [];
    const metaPlay = async ({ mount }: Ctx) => {
      await mount();
    };
    const prepared = prepareStory(
      'Primary',
      { afterEach: () => order.push('story') },
      { title: 'A', play: metaPlay, afterEach: [() => order.push('meta')] },
      { afterEach: () => order.push('preview') },
    );
    expect(prepared.play).toBe(metaPlay);
    expect(prepared.usesMount).toBe(true);
    await runAfterEach(prepared, {} as StoryContext);
    expect(order).toEqual(['story', 'meta', 'preview']);
  });

  test('decorate wraps another render function in the same decorators', () => {
    const prepared = prepareStory(
      'Primary',
      { render: () => 'story' },
      { title: 'A', decorators: [(Story: () => unknown) => `[${String(Story())}]`] },
    );
    expect(prepared.unboundStoryFn({} as StoryContext)).toBe('[story]');
    expect(prepared.decorate(() => 'ui')({} as StoryContext)).toBe('[ui]');
  });
});

describe('beforeAll', () => {
  test('hooks run in order, cleanups in reverse; composed across preview layers', async () => {
    const order: string[] = [];
    const hook = (name: string) => () => {
      order.push(name);
      return () => order.push(`cleanup ${name}`);
    };
    const composed = composeProjectAnnotations([
      { beforeAll: hook('addon'), afterEach: () => order.push('afterEach addon') },
      { beforeAll: hook('preview') },
      { beforeAll: 'not a function' },
    ]);
    const cleanup = await runBeforeAll(
      composed.beforeAll === undefined ? [] : [composed.beforeAll],
    );
    expect(order).toEqual(['addon', 'preview']);
    await cleanup();
    expect(order).toEqual(['addon', 'preview', 'cleanup preview', 'cleanup addon']);
    expect(composed.afterEach).toHaveLength(1);
    expect(composeProjectAnnotations([{}]).beforeAll).toBeUndefined();
  });
});

describe('createMounter', () => {
  test('mount() renders the story, mount(ui) renders ui inside the decorators', async () => {
    const prepared = prepareStory(
      'Primary',
      { render: () => '<b>story</b>' },
      { title: 'A', decorators: [(Story: () => unknown) => `<div>${String(Story())}</div>`] },
    );
    const el: HTMLElement = document.createElement('div');
    const context = { canvasElement: el } as StoryContext;
    const mounter = createMounter(prepared, context, (fn) => vanilla.render(fn, el, context), el);
    expect(mounter.mounted).toBe(false);
    const canvas = (await mounter.mount()) as { getByText: (t: string) => HTMLElement };
    expect(mounter.mounted).toBe(true);
    expect(canvas.getByText('story').tagName).toBe('B');
    await mounter.mount('<i>ui</i>');
    expect(el.innerHTML).toBe('<div><i>ui</i></div>');
    await mounter.renderStory();
    expect(el.innerHTML).toBe('<div><b>story</b></div>');
  });
});

describe('story tests (@soroe/soroe/vitest, @soroe/soroe/bun-test)', () => {
  const renderer = vanilla;

  test('beforeAll runs once per preview; mount and afterEach', async () => {
    const order: string[] = [];
    const preview = {
      beforeAll: () => {
        order.push('beforeAll');
      },
      afterEach: () => order.push('afterEach preview'),
    };
    const prepared = prepareStory(
      'Mounted',
      {
        play: async ({ mount, canvasElement }: Ctx) => {
          order.push(`before ${String(canvasElement.childElementCount)}`);
          await mount();
          order.push(`after ${String(canvasElement.childElementCount)}`);
        },
      },
      { title: 'A', render: () => '<p>hi</p>' },
      preview,
    );
    await runStory(prepared, { renderer, preview, a11y: false });
    await runStory(prepared, { renderer, preview, a11y: false });
    expect(order).toEqual([
      'beforeAll',
      'before 0',
      'after 1',
      'afterEach preview',
      'before 0',
      'after 1',
      'afterEach preview',
    ]);
  });

  test('a play that never calls mount, or calls it without destructuring, fails', async () => {
    const never = prepareStory(
      'Never',
      { play: async ({ mount }: Ctx) => typeof mount },
      { title: 'A', render: () => '<p>hi</p>' },
    );
    await expect(runStory(never, { renderer, a11y: false })).rejects.toBeInstanceOf(
      NoStoryMountedError,
    );
    const notDestructured = prepareStory(
      'Plain',
      { play: (context: Ctx) => context.mount() },
      { title: 'A', render: () => '<p>hi</p>' },
    );
    await expect(runStory(notDestructured, { renderer, a11y: false })).rejects.toThrow(
      'can only be used when play destructures it',
    );
  });
});

describe('portable stories', () => {
  test('play gets canvas back from mount and runs afterEach', async () => {
    const order: string[] = [];
    const story = composeStory(
      {
        play: async ({ mount }: Ctx) => {
          const canvas = (await mount()) as { getByText: (t: string) => HTMLElement };
          order.push(canvas.getByText('hi').tagName);
        },
        afterEach: () => order.push('afterEach'),
      },
      { title: 'A', render: () => '<p>hi</p>' },
    );
    const el = document.createElement('div');
    el.innerHTML = '<p>hi</p>';
    await story.play?.({ canvasElement: el });
    expect(order).toEqual(['P', 'afterEach']);

    const plain = composeStory({ play: (c: Ctx) => c.mount() }, { title: 'A' });
    await expect(plain.play?.({ canvasElement: el })).rejects.toThrow('destructures');
  });
});

describe('play-fn tag', () => {
  test('stories with play (or a meta with play) get it in the index', () => {
    const info = analyzeCsf(
      `export default { title: 'A' };
export const WithPlay = { play: async () => {} };
export const Assigned = {};
Assigned.play = async () => {};
export const Plain = { args: {} };`,
      'A.stories.ts',
      'src/A.stories.ts',
    );
    expect(info.tags).toEqual([]);
    expect(Object.fromEntries(info.stories.map((s) => [s.exportName, s.tags]))).toEqual({
      WithPlay: ['play-fn'],
      Assigned: ['play-fn'],
      Plain: [],
    });
    const meta = analyzeCsf(
      `export default { title: 'B', tags: ['x'], play: async () => {} };
export const One = {};`,
      'B.stories.ts',
      'src/B.stories.ts',
    );
    expect(meta.tags).toEqual(['x', 'play-fn']);
  });
});

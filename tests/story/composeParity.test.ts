/**
 * What a story is composed of, where Soroe gave another answer than Storybook. The expected values
 * are the answers of Storybook 11.1's `composeStory` to the same preview, meta and story.
 */
import { describe, expect, test } from 'bun:test';

import type { Args, StoryContext } from '../../src/shared/types';
import { composeStory } from '../../src/story/run/portable';
import { setupDom } from '../support/dom';

setupDom('<div id="storybook-root"></div>');

const render = (args: Args, context: StoryContext) => ({
  args: { ...args },
  loaded: context.loaded,
});
const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function rendered(story: unknown, meta: unknown, preview: object): Promise<unknown> {
  const Story = composeStory(story, meta, {
    preview: { render, ...preview },
    exportName: 'Primary',
  });
  await Story.load();
  return Story();
}

describe('composed like Storybook', () => {
  test('tags start with dev and test, and a later `!tag` or `tag` wins', () => {
    const Story = composeStory(
      { tags: ['test', '!a'] },
      { tags: ['!test', 'b'] },
      { preview: { render, tags: ['a', 'p'] }, exportName: 'Primary' },
    );
    expect(Story.tags).toEqual(['dev', 'p', 'b', 'test']);
    expect(composeStory({}, {}, { preview: { render } }).tags).toEqual(['dev', 'test']);
  });

  test('an arg whose `if` does not hold is not given to the story', async () => {
    const meta = {
      argTypes: {
        b: { if: { arg: 'a', truthy: true } },
        c: { if: { arg: 'a', truthy: false } },
      },
      args: { a: false, b: 'B', c: 'C' },
    };
    expect(await rendered({}, meta, {})).toEqual({ args: { a: false, c: 'C' }, loaded: {} });
  });

  test('loaders run for the preview, then the meta, then the story', async () => {
    const log: string[] = [];
    const loader = (name: string, ms: number, value: object) => async () => {
      await wait(ms);
      log.push(name);
      return { x: name, ...value };
    };
    const out = await rendered(
      { loaders: [loader('story', 0, {})] },
      { loaders: [loader('meta slow', 10, { m: 1 }), loader('meta fast', 0, {})] },
      { loaders: [loader('preview', 20, { p: 1 })] },
    );
    // Within one of the three, loaders run together
    expect(log).toEqual(['preview', 'meta fast', 'meta slow', 'story']);
    expect(out).toEqual({ args: {}, loaded: { x: 'story', p: 1, m: 1 } });
  });

  test('`decorators` and `loaders` may be one function instead of a list', async () => {
    const log: string[] = [];
    const decorator = (name: string) => (Story: () => unknown) => {
      log.push(name);
      return Story();
    };
    const out = await rendered(
      { decorators: decorator('story decorator') },
      {
        decorators: decorator('meta decorator'),
        loaders: () => {
          log.push('meta loader');
          return { one: 1 };
        },
      },
      {},
    );
    expect(log).toEqual(['meta loader', 'meta decorator', 'story decorator']);
    expect(out).toEqual({ args: {}, loaded: { one: 1 } });
  });

  test('`mapping` also maps numbers and booleans', async () => {
    const meta = {
      argTypes: {
        n: { mapping: { 1: 'one' } },
        b: { mapping: { true: 'yes', false: 'no' } },
        list: { mapping: { a: 'A', 2: 'two' } },
        // not a key of its own: `toString` is on every object
        own: { mapping: { a: 'A' } },
      },
      args: { n: 1, b: true, list: ['a', 2, 'z'], own: 'toString' },
    };
    expect(await rendered({}, meta, {})).toMatchObject({
      args: { n: 'one', b: 'yes', list: ['A', 'two', 'z'], own: 'toString' },
    });
  });

  test('a parameter set to undefined does not remove the one below it', () => {
    const Story = composeStory(
      { parameters: { probe: { d: undefined } } },
      { parameters: { probe: { a: undefined, b: undefined, arr: [3] } } },
      {
        preview: { render, parameters: { probe: { a: 1, b: { c: 1 }, arr: [1, 2] } } },
        exportName: 'Primary',
      },
    );
    expect(Story.parameters['probe']).toEqual({ a: 1, b: { c: 1 }, arr: [3], d: undefined });
  });
});

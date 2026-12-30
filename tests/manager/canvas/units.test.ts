import { describe, expect, test } from 'bun:test';

import { isPlainObject, stringArray, stringOr, stringRecord } from '../../../src/shared/guards';
import {
  defaultRender as reactRender,
  sourceSnippet as reactSnippet,
} from '../../../src/story/renderers/react';
import { sourceSnippet as vanillaSnippet } from '../../../src/story/renderers/vanilla';
import { createContext, prepareStory, withLoaders } from '../../../src/story/run/compose';
import { composeStory, setProjectAnnotations } from '../../../src/story/run/portable';
import { fn, isMock } from '../../../src/story/testing/fn';
import { assert, sleep, waitFor } from '../../../src/story/testing/testing';
import { pick } from '../../support/helpers';

const placeholder = {} as HTMLElement;

describe('fn()', () => {
  test('records calls, results and thrown errors', () => {
    const spy = fn((n: number) => {
      if (n < 0) throw new Error('negative');
      return n * 2;
    }).mockName('double');
    expect(spy(2)).toBe(4);
    expect(() => spy(-1)).toThrow('negative');
    expect(spy.mock.calls).toEqual([[2], [-1]]);
    expect(spy.mock.results.map((r) => r.type)).toEqual(['return', 'throw']);
    expect(spy.getMockName()).toBe('double');
    expect(isMock(spy)).toBe(true);
    expect(isMock(() => 1)).toBe(false);
  });

  test('mockClear and mockImplementation', () => {
    const spy = fn<() => string | undefined>();
    expect(spy()).toBeUndefined();
    spy.mockImplementation(() => 'hi').mockClear();
    expect(spy.mock.calls).toHaveLength(0);
    expect(spy()).toBe('hi');
  });
});

describe('guards', () => {
  test('narrow unknown values', () => {
    expect(isPlainObject({ a: 1 })).toBe(true);
    expect(isPlainObject(new Date())).toBe(false);
    expect(stringOr(1, 'x')).toBe('x');
    expect(stringArray(['a', 1])).toBeUndefined();
    expect(stringRecord({ a: 'b' })).toEqual({ a: 'b' });
    expect(stringRecord({ a: 1 })).toBeUndefined();
  });
});

describe('loaders and context', () => {
  test('withLoaders merges every loader result into `loaded`', async () => {
    const prepared = prepareStory(
      'A',
      { loaders: [() => ({ a: 1 }), async () => ({ b: 2 })], render: () => 'x' },
      { title: 'T' },
    );
    const ctx = createContext(prepared, {}, {}, placeholder, 'docs');
    expect(ctx.viewMode).toBe('docs');
    const full = await withLoaders(prepared, ctx);
    expect(full.loaded).toEqual({ a: 1, b: 2 });
  });

  test("the context carries the meta's component and Storybook's other story fields", () => {
    const prepared = prepareStory(
      'Primary',
      { args: { label: 'Go' }, tags: ['beta'] },
      { title: 'Components/Badge', component: 'swc-badge' },
    );
    expect(createContext(prepared, {}, {}, placeholder)).toMatchObject({
      component: 'swc-badge',
      componentId: 'components-badge',
      kind: 'Components/Badge',
      story: 'Primary',
      initialArgs: { label: 'Go' },
    });
    expect(createContext(prepared, {}, {}, placeholder).tags).toContain('beta');
  });
});

describe('portable stories', () => {
  test('project annotations and play functions', async () => {
    setProjectAnnotations({ args: { theme: 'dark' } });
    const steps: string[] = [];
    const story = composeStory(
      {
        render: (args: Record<string, unknown>) => args,
        play: async ({ step }: { step: (label: string, run: () => unknown) => Promise<void> }) => {
          await step('one', () => steps.push('one'));
        },
      },
      { title: 'P' },
      { exportName: 'Main' },
    );
    expect(pick(story(), 'theme')).toBe('dark');
    await story.play?.({ canvasElement: placeholder });
    expect(steps).toEqual(['one']);
    setProjectAnnotations({});
  });
});

describe('source snippets', () => {
  const Button = (props: { label: string }): string => props.label;

  test('react', () => {
    expect(reactSnippet(Button, { label: 'Hi', primary: true })).toBe(
      '<Button label="Hi" primary />',
    );
    expect(reactSnippet(Button, { a: 1, b: 2, onClick: fn() })).toBe(
      '<Button\n  a={1}\n  b={2}\n  onClick={() => {}}\n/>',
    );
    expect(reactSnippet(Button, { children: 'text' })).toBe('<Button>text</Button>');
    expect(reactSnippet({}, {})).toBeUndefined();
    expect(pick(reactRender(Button, { label: 'x' }), 'props', 'label')).toBe('x');
    expect(() => reactRender(42, {})).toThrow('not a React component');
  });

  test('vanilla', () => {
    expect(vanillaSnippet('my-el', { label: 'a"b', on: true, n: 2, fn: fn() })).toBe(
      '<my-el label="a&quot;b" on n="2"></my-el>',
    );
    expect(vanillaSnippet(Button, {})).toBeUndefined();
  });
});

describe('play helpers', () => {
  test('waitFor retries until the assertion holds', async () => {
    let n = 0;
    const value = await waitFor(
      () => {
        n += 1;
        assert(n >= 3, 'not yet');
        return n;
      },
      { interval: 1 },
    );
    expect(value).toBe(3);
  });

  test('waitFor rethrows after the timeout', async () => {
    await sleep(0);
    await expect(
      waitFor(() => assert(false, 'never'), { timeout: 10, interval: 2 }),
    ).rejects.toThrow('never');
  });
});

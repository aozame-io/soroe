import { describe, expect, test } from 'bun:test';

import { inferControls } from '../../src/shared/csf/argTypes';
import type { Decorator } from '../../src/shared/types';
import { decorateStory, prepareStory } from '../../src/story/run/compose';
import { fn } from '../../src/story/testing/spy';
import { context, pick } from '../support/helpers';

const wrapped = (wrap: string, inner: unknown): { wrap: string; inner: unknown } => ({
  wrap,
  inner,
});

describe('prepareStory', () => {
  const Comp = (props: Record<string, unknown>) => ({ type: 'Comp', props });
  const meta = {
    title: 'Group/Comp',
    component: Comp,
    args: { label: 'meta', size: 2 },
    argTypes: { tone: { options: ['a', 'b'] } },
    parameters: { layout: 'centered', docs: { a: 1 } },
    decorators: [((Story) => wrapped('meta', Story())) as Decorator],
  };
  const preview = {
    args: { theme: 'light' },
    parameters: { docs: { b: 2 } },
    decorators: [((Story) => wrapped('preview', Story())) as Decorator],
  };

  test("the story's file is in `parameters.fileName`, unless the story file sets it", () => {
    const parameters = (own: object): unknown => {
      const story = prepareStory('A', {}, { parameters: own }, preview, 'T', {
        fileName: './src/a.stories.ts',
      });
      return story.parameters;
    };
    expect(parameters({})).toEqual({ docs: { b: 2 }, fileName: './src/a.stories.ts' });
    expect(parameters({ fileName: 'mine' })).toEqual({ docs: { b: 2 }, fileName: 'mine' });
  });

  test('merges args, parameters and decorators in order', () => {
    const story = prepareStory(
      'Primary',
      {
        args: { label: 'story' },
        decorators: [((S) => wrapped('story', S())) as Decorator],
      },
      meta,
      preview,
      meta.title,
      {
        defaultRender: (c, args) => (c as typeof Comp)(args),
      },
    );
    expect(story.id).toBe('group-comp--primary');
    expect(story.initialArgs).toEqual({ theme: 'light', label: 'story', size: 2 });
    expect(story.parameters).toEqual({ layout: 'centered', docs: { b: 2, a: 1 } });
    const out = story.unboundStoryFn(context(story.initialArgs));
    expect(pick(out, 'wrap')).toBe('preview');
    expect(pick(out, 'inner', 'wrap')).toBe('meta');
    expect(pick(out, 'inner', 'inner', 'wrap')).toBe('story');
    expect(pick(out, 'inner', 'inner', 'inner')).toEqual({
      type: 'Comp',
      props: story.initialArgs,
    });
  });

  test('infers controls', () => {
    const story = prepareStory('A', {}, meta, {}, meta.title);
    expect(story.argTypes['label']?.control).toEqual({ type: 'text' });
    expect(story.argTypes['size']?.control).toEqual({ type: 'number' });
    expect(story.argTypes['tone']?.control).toEqual({ type: 'inline-radio' });
  });

  test('CSF2 function stories', () => {
    const Legacy = Object.assign((args: { name: string }) => `hi ${args.name}`, {
      args: { name: 'bun' },
    });
    const story = prepareStory('Legacy', Legacy, { title: 'X' });
    expect(story.unboundStoryFn(context(story.initialArgs))).toBe('hi bun');
  });

  test('decorators can override args', () => {
    const fnStory = decorateStory(
      (args) => pick(args, 'n'),
      [(Story): unknown => Story({ args: { n: 2 } })],
    );
    expect(fnStory(context({ n: 1 }))).toBe(2);
  });

  test("a renderer's `decorated` hook sees what each decorator returned, unless it is Story() itself", () => {
    const seen: unknown[] = [];
    const decorated = (result: unknown, story: () => unknown): unknown => {
      seen.push(result);
      return { wrapped: result, inner: story() };
    };
    const fnStory = decorateStory(
      () => 'story',
      [(Story): unknown => Story(), (): unknown => 'wrapper'],
      { decorated },
    );
    expect(fnStory(context({}))).toEqual({ wrapped: 'wrapper', inner: 'story' });
    expect(seen).toEqual(['wrapper']);
  });
});

describe('inferControls', () => {
  test('value based inference', () => {
    const at = inferControls(
      { a: {}, b: {}, c: {}, d: {}, e: {}, onClick: {} },
      { a: true, b: '#ff0000', c: { x: 1 }, d: new Date(0), e: 'text', onClick: fn() },
    );
    expect(at['a']?.control).toEqual({ type: 'boolean' });
    expect(at['b']?.control).toEqual({ type: 'color' });
    expect(at['c']?.control).toEqual({ type: 'object' });
    expect(at['d']?.control).toEqual({ type: 'date' });
    expect(at['e']?.control).toEqual({ type: 'text' });
    expect(at['onClick']?.action).toBe('onClick');
    expect(at['onClick']?.control).toEqual({ type: 'function' });
  });

  test('a declared type without a value: the type decides, and unknown types get the object control', () => {
    const at = inferControls(
      {
        user: { type: { name: 'other', value: 'User' } },
        mixed: { type: { name: 'union' } },
        label: { type: { name: 'string' } },
        sym: { type: { name: 'symbol' } },
        child: { type: { name: 'other', value: 'ReactNode' } },
      },
      { child: 'text' },
    );
    expect(at['user']?.control).toEqual({ type: 'object' });
    expect(at['mixed']?.control).toEqual({ type: 'object' });
    expect(at['label']?.control).toEqual({ type: 'text' });
    expect(at['sym']?.control).toBe(false);
    // With a value, the value decides
    expect(at['child']?.control).toEqual({ type: 'text' });
  });

  test('actions via argTypesRegex for undefined args', () => {
    const at = inferControls({ onSubmit: {} }, {}, /^on[A-Z]/u);
    expect(at['onSubmit']?.action).toBe('onSubmit');
  });
});

test('a malformed argType does not take the others away', () => {
  const meta = { title: 'A', argTypes: { size: { control: 'select', options: ['a', 'b'] } } };
  const story = { argTypes: { none: null, text: 'string', kept: { options: 'not a list' } } };
  const { argTypes } = prepareStory('Primary', story, meta);
  expect(Object.keys(argTypes).toSorted()).toEqual(['kept', 'size']);
  expect(argTypes['kept']?.options).toBeUndefined();
  expect(argTypes['size']?.options).toEqual(['a', 'b']);
});

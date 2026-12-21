import { describe, expect, test } from 'bun:test';

import { decorateStory, inferControls, prepareStory } from '../src/compose';
import { fn } from '../src/fn';
import type { Decorator } from '../src/types';

describe('prepareStory', () => {
  const Comp = (props: Record<string, unknown>) => ({ type: 'Comp', props });
  const meta = {
    title: 'Group/Comp',
    component: Comp,
    args: { label: 'meta', size: 2 },
    argTypes: { tone: { options: ['a', 'b'] } },
    parameters: { layout: 'centered', docs: { a: 1 } },
    decorators: [((Story) => ({ wrap: 'meta', inner: Story() })) as Decorator],
  };
  const preview = {
    args: { theme: 'light' },
    parameters: { docs: { b: 2 } },
    decorators: [((Story) => ({ wrap: 'preview', inner: Story() })) as Decorator],
  };

  test('merges args, parameters and decorators in order', () => {
    const story = prepareStory(
      'Primary',
      {
        args: { label: 'story' },
        decorators: [((S) => ({ wrap: 'story', inner: S() })) as Decorator],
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
    const out = story.unboundStoryFn({ args: story.initialArgs } as any) as any;
    expect(out.wrap).toBe('preview');
    expect(out.inner.wrap).toBe('meta');
    expect(out.inner.inner.wrap).toBe('story');
    expect(out.inner.inner.inner).toEqual({ type: 'Comp', props: story.initialArgs });
  });

  test('infers controls', () => {
    const story = prepareStory('A', {}, meta, {}, meta.title);
    expect(story.argTypes.label?.control).toEqual({ type: 'text' });
    expect(story.argTypes.size?.control).toEqual({ type: 'number' });
    expect(story.argTypes.tone?.control).toEqual({ type: 'inline-radio' });
  });

  test('CSF2 function stories', () => {
    const Legacy = Object.assign((args: any) => `hi ${args.name}`, { args: { name: 'bun' } });
    const story = prepareStory('Legacy', Legacy, { title: 'X' });
    expect(story.unboundStoryFn({ args: story.initialArgs } as any)).toBe('hi bun');
  });

  test('decorators can override args', () => {
    const fnStory = decorateStory((args) => args.n, [(Story) => Story({ args: { n: 2 } })]);
    expect(fnStory({ args: { n: 1 } } as any)).toBe(2);
  });
});

describe('inferControls', () => {
  test('value based inference', () => {
    const at = inferControls(
      { a: {}, b: {}, c: {}, d: {}, e: {}, onClick: {} },
      { a: true, b: '#ff0000', c: { x: 1 }, d: new Date(0), e: 'text', onClick: fn() },
    );
    expect(at.a.control).toEqual({ type: 'boolean' });
    expect(at.b.control).toEqual({ type: 'color' });
    expect(at.c.control).toEqual({ type: 'object' });
    expect(at.d.control).toEqual({ type: 'date' });
    expect(at.e.control).toEqual({ type: 'text' });
    expect(at.onClick.action).toBe('onClick');
    expect(at.onClick.control).toBe(false);
  });

  test('actions via argTypesRegex for undefined args', () => {
    const at = inferControls({ onSubmit: {} }, {}, /^on[A-Z]/);
    expect(at.onSubmit.action).toBe('onSubmit');
  });
});

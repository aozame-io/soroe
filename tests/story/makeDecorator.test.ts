import { expect, test } from 'bun:test';

import { makeDecorator } from '../../src/previewApi';
import type { StoryContext } from '../../src/shared/types';

const context = (parameters: Record<string, unknown>): StoryContext =>
  ({ parameters }) as unknown as StoryContext;

const withBox = makeDecorator({
  name: 'withBox',
  parameterName: 'box',
  skipIfNoParametersOrOptions: true,
  wrapper: (getStory, _context, { options, parameters }): unknown => ({
    story: getStory() as string,
    options,
    parameters,
  }),
});

test('used as a decorator it reads parameters[parameterName], as in Storybook', () => {
  expect(withBox(() => 'story', context({ box: { pad: 4 } }))).toEqual({
    story: 'story',
    options: undefined,
    parameters: { pad: 4 },
  });
  // Neither parameters nor options, with skipIfNoParametersOrOptions: the story as it is
  expect(withBox(() => 'story', context({}))).toBe('story');
  // `disable` skips the wrapper
  expect(withBox(() => 'story', context({ box: { disable: true } }))).toBe('story');
});

test('withX(options) returns a decorator with those options; several arguments become an array', () => {
  expect(withBox({ pad: 8 })(() => 'story', context({}))).toEqual({
    story: 'story',
    options: { pad: 8 },
    parameters: undefined,
  });
  expect(withBox('a', 'b')(() => 'story', context({}))).toMatchObject({ options: ['a', 'b'] });
});

test('passing a story to the returned decorator alone throws as in Storybook', () => {
  const call = withBox({ pad: 8 }) as unknown as (story: unknown) => unknown;
  expect(() => call(() => 'story')).toThrow('Passing stories directly into withBox()');
});

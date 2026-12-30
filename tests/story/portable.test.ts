import { expect, test } from 'bun:test';

import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// oxlint-disable-next-line import/no-namespace -- composeStories はストーリーファイルの export をまとめて受け取る API
import * as ButtonStories from '../../examples/react/src/components/Button.stories';
import { defaultRender } from '../../src/story/renderers/react';
import { composeStories, composeStory } from '../../src/story/run/portable';
import { isMockFunction } from '../../src/story/testing/spy';

const { Primary, Danger, AllVariants } = composeStories(ButtonStories, { defaultRender });

function html(node: unknown): string {
  if (!isValidElement(node)) throw new Error('story did not return a React element');
  return renderToStaticMarkup(node);
}

test('composed stories render with merged args', () => {
  expect(Primary.args['label']).toBe('Button');
  expect(html(Primary())).toContain('acme-btn--primary');
  expect(html(Danger())).toContain('>Delete</button>');
  expect(html(Primary({ label: 'Override' }))).toContain('Override');
  expect((html(AllVariants()).match(/<button/gu) ?? []).length).toBe(4);
});

test('fn() spies record calls', () => {
  const { onClick }: Record<string, unknown> = Primary.args;
  if (!isMockFunction(onClick)) throw new Error('onClick is not a fn() spy');
  onClick('x');
  expect(onClick.mock.calls).toEqual([['x']]);
});

test('a function story (CSF 2) takes its name from the function or `storyName`', () => {
  const meta = { title: 'Fn', component: 'my-el' };
  function Named(): string {
    return 'named';
  }
  const named = composeStory(Named, meta);
  expect(named.storyName).toBe('Named');
  expect(named()).toBe('named');
  const renamed = composeStory(
    Object.assign(() => 'x', { storyName: 'Custom' }),
    meta,
  );
  expect(renamed.storyName).toBe('Custom');
  expect(
    composeStory(
      Object.assign(() => 'x', { storyName: undefined }),
      meta,
    ).id,
  ).toBe('fn--story');
});

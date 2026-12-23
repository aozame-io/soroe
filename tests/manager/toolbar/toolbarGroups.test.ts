/** The order of the tools at the start of the toolbar, and where the lines between two kinds stand. */
import { expect, test } from 'bun:test';

import { afterLine, byKind } from '../../../src/client/manager/toolbar/toolbarGroups';

const tools = (...ids: string[]): { id: string }[] => ids.map((id) => ({ id }));
const ids = (list: readonly { id: string }[]): string[] => list.map(({ id }) => id);

test('tools stand kind by kind: size, conditions, a closer look, a review', () => {
  const mixed = tools(
    'soroe/export/tool',
    'soroe/draw/tool',
    'storybook/outline',
    'storybook/dark-mode',
    'zoom',
    'storybook/measure-addon/tool',
    'soroe/pin-notes/tool',
    'storybook/viewport',
  );
  expect(ids(byKind(mixed))).toEqual([
    'zoom',
    'storybook/viewport',
    'storybook/dark-mode',
    'storybook/measure-addon/tool',
    'storybook/outline',
    'soroe/pin-notes/tool',
    'soroe/draw/tool',
    'soroe/export/tool',
  ]);
});

test('a menu of the project and a tool of another addon follow the conditions, in the order they came', () => {
  const sorted = byKind(
    tools('acme/tool', 'storybook/measure-addon/tool', 'global:density', 'storybook/viewport'),
  );
  expect(ids(sorted)).toEqual([
    'storybook/viewport',
    'acme/tool',
    'global:density',
    'storybook/measure-addon/tool',
  ]);
});

test('a line stands before each first tool of a kind, but not before the very first tool', () => {
  const row = tools(
    'zoom',
    'storybook/viewport',
    'storybook/dark-mode',
    'storybook/outline',
    'soroe/draw/tool',
  );
  expect([...afterLine(row)]).toEqual([
    'storybook/viewport',
    'storybook/outline',
    'soroe/draw/tool',
  ]);
});

test('a kind that has no tool in the row leaves no line behind', () => {
  expect([...afterLine(tools('storybook/viewport', 'soroe/draw/tool'))]).toEqual([
    'soroe/draw/tool',
  ]);
  expect([...afterLine(tools('zoom'))]).toEqual([]);
  expect([...afterLine([])]).toEqual([]);
});

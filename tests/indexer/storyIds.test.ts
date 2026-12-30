/**
 * The stories `test run` finds for ids and file exports. The expected messages are what Storybook
 * 11.0.7's `findStoryIds` returns for the same index.
 */
import { expect, test } from 'bun:test';

import { StoryInput, StoryInputs } from '../../src/server/tools/args';
import { findStoryIds } from '../../src/server/tools/storyIds';
import { read } from '../../src/shared/model/read';
import type { IndexEntry } from '../../src/shared/types';

const story = (id: string, title: string, name: string, exportName: string): IndexEntry => ({
  id,
  title,
  name,
  exportName,
  importPath: './src/components/Button.stories.tsx',
  type: 'story',
  tags: ['story', 'test'],
});

const entries: IndexEntry[] = [
  story('components-button--primary', 'Components/Button', 'Primary', 'Primary'),
  story('components-button--secondary', 'Components/Button', 'Secondary', 'Secondary'),
  story('components-button--large', 'Components/Button', 'Large', 'Large'),
  story('components-button--small', 'Components/Button', 'Small', 'Small'),
  story('components-button--danger', 'Components/Button', 'Danger', 'Danger'),
  story('components-button--icon', 'Components/Button', 'With icon', 'Icon'),
  {
    ...story('components-button--icon--test', 'Components/Button', 'Test', 'Icon'),
    subtype: 'test',
  },
  {
    ...story('forms-input--default', 'Forms/Input', 'Default', 'Default'),
    importPath: './src/Input.stories.tsx',
  },
];
const file = '/repo/src/components/Button.stories.tsx';
const messages = (inputs: object[]): string[] =>
  findStoryIds('/repo', entries, read(StoryInputs, inputs) ?? []).map((f) =>
    'entry' in f ? f.entry.id : f.errorMessage,
  );

test('by id: the entry, or the closest ids', () => {
  expect(
    messages([
      { storyId: 'components-button--primary' },
      { storyId: 'components-button--primry' },
      { storyId: 'button--primary' },
      { storyId: 'components-buton--larg' },
      { storyId: 'zzz' },
    ]),
  ).toEqual([
    'components-button--primary',
    'No story found for story ID "components-button--primry". Did you mean "components-button--primary", "components-button--icon", "components-button--large"?',
    'No story found for story ID "button--primary". Did you mean "components-button--primary", "components-button--small", "components-button--secondary"?',
    'No story found for story ID "components-buton--larg". Did you mean "components-button--large", "components-button--small", "components-button--danger"?',
    'No story found for story ID "zzz"',
  ]);
});

test('by file and export: the export, its name, or the closest stories of the file', () => {
  expect(
    messages([
      { absoluteStoryPath: file, exportName: 'Icon' },
      { absoluteStoryPath: file, exportName: 'X', explicitStoryName: 'Large' },
      { absoluteStoryPath: file, exportName: 'Primari' },
      { absoluteStoryPath: '/repo/src/None.stories.tsx', exportName: 'A' },
    ]),
  ).toEqual([
    'components-button--icon',
    'components-button--large',
    `No story found for export name "Primari" with absolute file path "${file}". Closest stories in that file: "components-button--primary" (named "Primary"), "components-button--small" (named "Small"), "components-button--large" (named "Large"), "components-button--danger" (named "Danger"), "components-button--secondary" (named "Secondary") (+1 more). If one of these is the story you meant, pass its ID as { storyId }`,
    'No story found for export name "A" with absolute file path "/repo/src/None.stories.tsx". soroe has no stories indexed for that file. Check the path, and that the file matches the `stories` globs in the soroe config',
  ]);
});

test('inputs that are neither shape are not story inputs', () => {
  expect(
    [{ storyId: 'a' }, { absoluteStoryPath: 'a', exportName: 'B' }, { a: 1 }, 'x'].map(
      (v) => read(StoryInput, v) !== undefined,
    ),
  ).toEqual([true, true, false, false]);
});

/**
 * Soroe gives the ids, names, titles and order that Storybook's own functions gave for the same
 * inputs (recorded by scripts/storybook/storybookAnswers.ts), so links and settings carry over.
 */
import { describe, expect, test } from 'bun:test';

import { titleOf } from '../../../src/compile/indexer/csfIndexer';
import { toTitleSpec } from '../../../src/compile/indexer/storiesSpec';
import { combineTags, storyNameFromExport, toId } from '../../../src/shared/csf/csf';
import { sortEntries } from '../../../src/shared/csf/storySort';
import type { IndexEntry } from '../../../src/shared/types';
import type { Answers } from './storybookAnswers';

const recorded: unknown = await Bun.file(new URL('storybookAnswers.json', import.meta.url)).json();
const answers = recorded as Answers;

function idOrNull(title: string, name: string): string | null {
  try {
    return toId(title, name);
  } catch {
    return null;
  }
}

describe(`the same answers as Storybook ${answers.storybook}`, () => {
  test('story ids', () => {
    answers.ids.forEach(([title, name, id]) => {
      expect({ title, name, id: idOrNull(title, name) }).toEqual({ title, name, id });
    });
  });

  test('story names from export names', () => {
    answers.names.forEach(([key, name]) => {
      expect({ key, name: storyNameFromExport(key) }).toEqual({ key, name });
    });
  });

  test('tags, with `!tag` removing one', () => {
    answers.tags.forEach(([tags, answer]) => {
      expect({ tags, answer: combineTags(...tags) }).toEqual({ tags, answer });
    });
  });

  test('titles, written or from the path, behind the titlePrefix', () => {
    answers.titles.forEach(({ answer, ...input }) => {
      expect({
        ...input,
        answer: titleOf(input.file, [toTitleSpec(input.stories)], input.title),
      }).toEqual({ ...input, answer });
    });
  });

  test('storySort', () => {
    answers.sorts.forEach(({ answer, ...input }) => {
      const entries = input.entries.map(({ title, name, file }, i): IndexEntry => ({
        id: String(i),
        title,
        name,
        exportName: name,
        importPath: `./${String(file)}`,
        type: 'story',
        tags: [],
      }));
      const sorted = sortEntries(entries, input.sort, answers.files).map((e) => Number(e.id));
      expect({ ...input, answer: sorted }).toEqual({ ...input, answer });
    });
  });
});

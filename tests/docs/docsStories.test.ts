import { afterEach, describe, expect, test } from 'bun:test';

import { docsStories, setHiddenFromAutodocs } from '../../src/shared/options/docsStories';
import type { IndexEntry, StoryIndex } from '../../src/shared/types';

const e = (id: string, tags: string[], more: Partial<IndexEntry> = {}): IndexEntry => ({
  id,
  title: 'Button',
  name: id,
  exportName: id,
  importPath: './Button.stories.ts',
  type: 'story',
  tags,
  ...more,
});
const index = (entries: IndexEntry[]): StoryIndex => ({
  v: 5,
  entries: Object.fromEntries(entries.map((x) => [x.id, x])),
});
const DOCS = e('button--docs', ['dev', 'autodocs'], { type: 'docs' });
const ids = (entries: IndexEntry[]): string[] =>
  docsStories(index([DOCS, ...entries]), DOCS).map((x) => x.id);

describe('stories on a docs page (Storybook rules)', () => {
  afterEach(() => {
    setHiddenFromAutodocs([]);
  });

  test('only the autodocs ones once any story has the tag; tests never', () => {
    expect(
      ids([
        e('button--a', ['dev', 'autodocs']),
        e('button--b', ['dev']), // `!autodocs`
        e('button--a:works', ['dev', 'test-fn'], { subtype: 'test' }),
        e('card--c', ['dev', 'autodocs']),
      ]),
    ).toEqual(['button--a']);
    expect(ids([e('button--a', ['dev']), e('button--b', ['dev'])])).toEqual([
      'button--a',
      'button--b',
    ]);
  });

  test('hideFromAutodocs tags from the config', () => {
    setHiddenFromAutodocs(['internal']);
    expect(ids([e('button--a', ['autodocs']), e('button--b', ['autodocs', 'internal'])])).toEqual([
      'button--a',
    ]);
  });
});

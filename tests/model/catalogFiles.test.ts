/** The files that catalogs give each other and the manager: `index.json` and the lists of changed stories. */
import { describe, expect, test } from 'bun:test';

import { read } from '../../src/model/read';
import { CatalogAnswer } from '../../src/options/catalogIndex';
import { ChangedStories, ReviewState, SeenStories } from '../../src/options/reviews';

const story = { id: 'a--b', title: 'A', name: 'B' };
const index = (more: Record<string, unknown>) =>
  read(CatalogAnswer, { v: 5, entries: {}, ...more });

describe("another catalog's index", () => {
  test('says what built it, and a damaged mark counts as none', () => {
    expect(index({ soroe: { format: 1, version: '0.1.0' } })).toMatchObject({
      maker: { kind: 'known', version: '0.1.0' },
    });
    expect(index({ soroe: { format: 2, version: '9.0.0' } })).toMatchObject({
      maker: { kind: 'newer', version: '9.0.0' },
    });
    [undefined, null, 'x', {}, { format: '1' }, { format: 0 }, { format: 1.5 }].forEach((soroe) => {
      expect(index({ soroe })).toMatchObject({ kind: 'index', maker: { kind: 'unmarked' } });
    });
  });

  test('a title that is far too long is cut, and an entry with no usable id is left out', () => {
    const long = { ...story, id: 'long--b', title: 'x'.repeat(600) };
    const noId = { ...story, id: 'x'.repeat(1001) };
    const answer = index({ entries: { 'a--b': story, 'long--b': long, noId } });
    expect(answer).toMatchObject({ entries: [{ id: 'a--b' }, { id: 'long--b' }] });
    const titles = answer?.kind === 'index' ? answer.entries.map((e) => e.title.length) : [];
    expect(titles).toEqual([1, 500]);
  });
});

test('a list of changed stories keeps what fits, and is empty where the file has nothing', () => {
  expect(read(ChangedStories, { since: 'main', new: ['a--b', 1, ''], modified: 'a--b' })).toEqual({
    since: 'main',
    head: '',
    new: ['a--b'],
    modified: [],
    affected: [],
    shared: [],
    unreachable: [],
  } as unknown as ChangedStories);
  expect(read(ChangedStories, '<!doctype html>')).toBeUndefined();
});

test('the marks of an older Soroe, which name no point to compare with, still count', () => {
  const seen = read(SeenStories, { head: 'abc', ids: ['a--b'] });
  expect(seen?.since).toBeUndefined();
  expect(seen).toMatchObject({ head: 'abc', ids: ['a--b'] });
});

test('a review state from the dev server is taken whole or not at all', () => {
  expect(read(ReviewState, { current: null, pending: null })).toEqual({
    current: null,
    pending: null,
  });
  expect(read(ReviewState, { current: { title: 'x' }, pending: null })).toBeUndefined();
  expect(read(ReviewState, { current: null })).toBeUndefined();
});

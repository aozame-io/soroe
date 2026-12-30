/** Which lists of changed stories `soroe build --review` writes when `compare` has several catalogs. */
import { expect, test } from 'bun:test';

import { reviewPoints } from '../../src/server/review/changed';

const main = { id: 'main' };
const v2 = { id: 'v2-0', ref: 'v2.0' };
const v1 = { id: 'v1-0', ref: 'v1.0' };
const old = { id: 'old' };

test('nothing without --review, whatever the config says', () => {
  expect(reviewPoints([], [])).toEqual([]);
  expect(reviewPoints([main, v2, v1], [])).toEqual([]);
});

test('one ref is the list of the first catalog, as before there were several', () => {
  const first = { file: 'review.json', since: 'origin/main' };
  expect(reviewPoints([], ['origin/main'])).toEqual([first]);
  expect(reviewPoints([main], ['origin/main'])).toEqual([first]);
  expect(reviewPoints([main, old], ['origin/main'])).toEqual([first]);
});

test('the other catalogs get a list of their own from their ref, in the config or in the flags', () => {
  expect(reviewPoints([main, v2, old, v1], ['origin/main'])).toEqual([
    { file: 'review.json', since: 'origin/main' },
    { file: 'review-v2-0.json', id: 'v2-0', since: 'v2.0' },
    { file: 'review-v1-0.json', id: 'v1-0', since: 'v1.0' },
  ]);
  // A flag wins over the config, and reaches a catalog that has no ref there
  expect(reviewPoints([main, v2, old], ['origin/main', 'abc123', 'def456'])).toEqual([
    { file: 'review.json', since: 'origin/main' },
    { file: 'review-v2-0.json', id: 'v2-0', since: 'abc123' },
    { file: 'review-old.json', id: 'old', since: 'def456' },
  ]);
});

test('more refs than catalogs is a mistake, not a list nobody can open', () => {
  expect(() => reviewPoints([main], ['origin/main', 'v1.0'])).toThrow(
    '--review: 2 refs, but 1 catalogs to compare with',
  );
  expect(() => reviewPoints([], ['origin/main', 'v1.0'])).toThrow('--review: 2 refs');
});

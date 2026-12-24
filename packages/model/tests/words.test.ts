/** The words, in each language and the app's own. */
import { expect, test } from 'bun:test';

import { en, ja, wordsOf, zh } from '../src/words';

test('come in the language, else in English', () => {
  expect([wordsOf('ja-JP', undefined), wordsOf('zh', undefined), wordsOf('fr', undefined)]).toEqual(
    [ja, zh, en],
  );
});

test('of the app take the place of ours', () => {
  const words = wordsOf('en', {
    details: 'About it',
    errors: { missing: 'Gone.' },
    views: { front: 'Entrance' },
  });
  expect([words.details, words.play]).toEqual(['About it', 'Play']);
  expect([words.errors.missing, words.errors.network]).toEqual(['Gone.', en.errors.network]);
  expect([words.views.front, words.views.back]).toEqual(['Entrance', 'Back']);
});

test.each([
  [en, 'Front left, from below', 'Bottom', 'Back'],
  [ja, '左前、やや下から', '真下', '背面'],
  [zh, '左前方，从下方看', '底部', '背面'],
])('tell where the model is seen from', (words, below, bottom, back) => {
  expect(words.sight('frontLeft', 'below')).toBe(below);
  expect(words.sight('frontLeft', 'bottom')).toBe(bottom);
  expect(words.sight('back', 'level')).toBe(back);
});

/**
 * Finding an item in ComboBox, MultiSelect, CommandPalette and ListBox: a word is found however it
 * is typed. The pairs are written out here, letter by letter.
 *
 *   カフェ is found by かふぇ and ｶﾌｪ, Café by cafe, Straße by STRASSE; が is not found by か
 */
import { expect, test } from 'bun:test';

import { array, constantFrom, integer, tuple } from 'fast-check';

import { matching, startingWith } from '../../packages/ui/jsx/lib/listNav';
import { oracle } from './oracle';

/** Ways to write one letter. */
const SAME = [
  ['a', 'A', 'ａ', 'á', 'À', 'ä'],
  ['e', 'É', 'ｅ', 'ê'],
  ['i', 'İ', 'Í'],
  ['か', 'カ', 'ｶ'],
  ['が', 'ガ', 'ｶﾞ'],
  ['ぱ', 'パ', 'ﾊﾟ'],
  ['ゔ', 'ヴ'],
  ['1', '１'],
  ['ss', 'ß', 'SS'],
] as const;
const letter = integer({ min: 0, max: SAME.length - 1 });

oracle<[number, number, number][]>({
  law: 'for every word, each way to write its letters finds it',
  authority: 'packages/ui-catalog/dom/docs/Rules.mdx: 探すときは … を同じとみなす',
  inputs: array(tuple(letter, integer({ min: 0, max: 5 }), integer({ min: 0, max: 5 })), {
    minLength: 1,
    maxLength: 8,
  }),
  edges: [
    [[4, 1, 2]],
    [
      [3, 1, 2],
      [5, 2, 0],
    ],
    [[2, 1, 0]],
  ],
  check: async (word) => {
    const as = (which: 1 | 2): string =>
      word.map((one) => SAME[one[0]]?.[one[which] % (SAME[one[0]]?.length ?? 1)] ?? '').join('');
    const items = [{ id: 'it', title: as(1) }];
    await Promise.resolve();
    expect(matching(items, as(2))).toEqual(items);
    expect(startingWith(items, undefined, as(2))).toBe('it');
  },
});

oracle<string>({
  law: 'for every letter with a mark that makes it another one, the plain letter does not find it',
  authority: 'packages/ui-catalog/dom/docs/Rules.mdx: が is not か, and vowel signs are letters',
  inputs: constantFrom('がか', 'ぱは', 'ばは', 'ヴウ', 'กิก', 'किक'),
  edges: ['がか'],
  check: async (pair) => {
    const plain = pair.slice(-1);
    const items = [{ id: 'it', title: pair.slice(0, -1) }];
    await Promise.resolve();
    // Thai and Hindi add the vowel after the letter, so the letter alone is the start of it
    expect(matching(items, plain)).toEqual(/[\u0900-\u0EFF]/u.test(pair) ? items : []);
    expect(matching([{ id: 'it', title: plain }], pair.slice(0, -1))).toEqual([]);
  },
});

test('words in any order still find an item', () => {
  const items = [{ id: '1', title: 'São Paulo', keywords: 'Brasil ブラジル' }];
  expect(matching(items, 'ぶらじる sao')).toEqual(items);
  expect(matching(items, 'chile')).toEqual([]);
});

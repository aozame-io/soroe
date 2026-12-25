/**
 * The on-screen keyboard changes a text only where the caret or the selection is: what is typed
 * goes in there, the key that deletes takes it out again, and a mark (゛) touches one character.
 */
import { expect } from 'bun:test';

import { array, constantFrom, nat, record, type Arbitrary } from 'fast-check';

import { kanaKeys } from '../../../packages/ui/jsx/lib/keyboardKana';
import { changing, deleting, edited } from '../../../packages/ui/jsx/lib/keyboardText';
import { oracle } from '../oracle';

/** Characters of one, two and more code units, none of which joins the one before it. */
const LETTERS = [
  'a',
  'Z',
  '7',
  ' ',
  '\n',
  'か',
  'が',
  'は',
  'ぱ',
  'っ',
  '、',
  '漢',
  '😀',
  '👍🏽',
  '🇯🇵',
];
const letters = array(constantFrom(...LETTERS), { maxLength: 8 });

type Typed = { before: string[]; chosen: string[]; after: string[]; typed: string[] };
const typedInputs: Arbitrary<Typed> = record({
  before: letters,
  chosen: letters,
  after: letters,
  typed: letters,
});

oracle<Typed>({
  law: 'for every text, selection and typed characters, only the selection is replaced, the caret stands behind what was typed, and deleting once for each typed character leaves the text without the selection',
  authority:
    'docs/ui/components/keyboard.md "How it types": at the caret, over what is selected; the delete key takes away the character before the caret',
  inputs: typedInputs,
  edges: [
    { before: [], chosen: [], after: [], typed: [] },
    { before: [], chosen: [], after: [], typed: ['👍🏽'] },
    { before: ['a'], chosen: ['😀', 'か'], after: ['🇯🇵'], typed: ['🇯🇵', '\n'] },
    { before: ['🇯🇵'], chosen: [], after: ['🇯🇵'], typed: ['a'] },
  ],
  check: async ({ before, chosen, after, typed }) => {
    await Promise.resolve();
    const [head, tail] = [before.join(''), after.join('')];
    const start = head.length;
    let [value, caret] = edited(head + chosen.join('') + tail, {
      start,
      end: start + chosen.join('').length,
      text: typed.join(''),
    });
    expect(value).toBe(head + typed.join('') + tail);
    expect(caret).toBe(head.length + typed.join('').length);
    for (const _ of typed) {
      const back = deleting(value, caret, caret);
      if (back === undefined) throw new Error('nothing to delete');
      [value, caret] = edited(value, back);
    }
    expect([value, caret]).toEqual([head + tail, head.length]);
    // At the start of the text there is nothing before the caret
    expect(deleting(tail, 0, 0)).toBeUndefined();
  },
});

type Mark = { before: string[]; after: string[]; mark: number };
const MARKS = (kanaKeys.planes['kana'] ?? [])
  .flat()
  .flatMap((key) => (typeof key === 'object' && key.change !== undefined ? [key.change] : []));
/** Each kana with the ones its marks make of it, from the table of the Japanese syllabary. */
const FAMILIES = [
  'かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'ちぢ',
  'つづっ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ', 'うゔぅ', 'あぁ', 'いぃ',
  'えぇ', 'おぉ', 'やゃ', 'ゆゅ', 'よょ', 'わゎ',
]; // prettier-ignore
const familyOf = (kana: string): string => FAMILIES.find((family) => family.includes(kana)) ?? '';

oracle<Mark>({
  law: 'for every text and caret, a mark key changes nothing but the one kana before the caret, to a kana of the same family, and leaves every other character alone',
  authority:
    'docs/ui/components/keyboard.md "Hiragana": the marks are pressed after the letter, か then ゛ gives が',
  inputs: record({ before: letters, after: letters, mark: nat({ max: 2 }) }),
  edges: [
    { before: [], after: ['か'], mark: 0 },
    { before: ['か'], after: [], mark: 0 },
    { before: ['ぱ'], after: ['は'], mark: 0 },
    { before: ['は'], after: [], mark: 1 },
    { before: ['っ'], after: [], mark: 2 },
    { before: ['か', '😀'], after: [], mark: 0 },
    { before: ['a'], after: [], mark: 2 },
  ],
  check: async ({ before, after, mark }) => {
    await Promise.resolve();
    const change = MARKS[mark];
    if (change === undefined) throw new Error('the kana keyboard has three mark keys');
    const [head, tail] = [before.join(''), after.join('')];
    const last = before.at(-1) ?? '';
    const made = changing(head + tail, head.length, head.length, change);
    if (made === undefined) {
      // Nothing of the family is left to go to with this mark, or it is no kana with marks
      expect(familyOf(last) === '' || !Object.hasOwn(change, last)).toBe(true);
      return;
    }
    const [value, caret] = edited(head + tail, made);
    const now = value.slice(head.length - last.length, caret);
    expect(value).toBe(before.slice(0, -1).join('') + now + tail);
    expect(caret).toBe(head.length);
    expect(now).not.toBe(last);
    expect(familyOf(last)).toContain(now);
    // With something selected a mark does nothing
    expect(changing(head + tail, 0, head.length, change)).toBeUndefined();
  },
});

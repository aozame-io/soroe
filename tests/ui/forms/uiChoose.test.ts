/** The lists to choose from: what finds an item, and where the keys go. */
import { describe, expect, test } from 'bun:test';

import { ITEMS } from '../../chooseLists';

const { matching, moved, startingWith } = await import('../../../packages/ui/jsx/listNav');
const { createTyped } = await import('../../../packages/ui/jsx/typed');

describe('finding an item', () => {
  const ids = (text: string): string[] => matching(ITEMS, text).map(({ id }) => id);
  test('every word is in it, in any width and case', () => {
    expect(ids('')).toEqual(['ja', 'in', 'it', 'fr']);
    expect(ids(' ｊＡ ')).toEqual(['ja']);
    expect(ids('ﾆｯﾎﾟﾝ')).toEqual(['ja']);
    expect(ids('europe it')).toEqual(['it']);
    expect(ids('europe japan')).toEqual([]);
  });
  test('the moves skip what is off and go round', () => {
    expect(moved(ITEMS, 'ja', 'next')).toBe('it');
    expect(moved(ITEMS, 'it', 'previous')).toBe('ja');
    expect(moved(ITEMS, 'fr', 'next')).toBe('ja');
    expect(moved(ITEMS, 'ja', 'previous')).toBe('fr');
    expect(moved(ITEMS, undefined, 'next')).toBe('ja');
    expect(moved(ITEMS, undefined, 'last')).toBe('fr');
    expect(moved([], undefined, 'next')).toBeUndefined();
  });
  test('letters lead to a title that starts with them', () => {
    expect(startingWith(ITEMS, 'ja', 'i')).toBe('it');
    expect(startingWith(ITEMS, 'it', 'it')).toBe('it');
    expect(startingWith(ITEMS, 'ja', 'x')).toBeUndefined();
    const typed = createTyped();
    expect(['i', 't', 'a'].map((letter) => typed.add(letter))).toEqual(['i', 'it', 'ita']);
    const same = createTyped();
    expect(['i', 'i'].map((letter) => same.add(letter))).toEqual(['i', 'i']);
    const slow = createTyped(-1);
    expect(['i', 't'].map((letter) => slow.add(letter))).toEqual(['i', 't']);
  });
});

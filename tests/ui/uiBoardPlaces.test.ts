/** Where the cards of a board are, and where a key or a pointer takes one. */
import { describe, expect, test } from 'bun:test';

import {
  placeAt,
  placeForGap,
  placeForKey,
  placeOf,
  withCard,
} from '../../packages/ui/jsx/lib/boardPlaces';

const CARDS = [
  { id: 'a', title: 'Milk', column: 'todo' },
  { id: 'd', title: 'Invoice', column: 'doing' },
  { id: 'b', title: 'Plants', column: 'todo' },
  { id: 'c', title: 'Ada', column: 'todo' },
] as const;
const ids = (cards: readonly { id: string; column: string }[]) =>
  cards.map(({ id, column }) => `${id}:${column}`).join(' ');

describe('the place of a card', () => {
  test('is its column and how many cards of that column are before it', () => {
    expect(placeOf(CARDS, 'c')).toEqual({ column: 'todo', index: 2 });
    expect(placeOf(CARDS, 'd')).toEqual({ column: 'doing', index: 0 });
    expect(placeOf(CARDS, 'x')).toBeUndefined();
  });
});

describe('the cards with one moved', () => {
  test('in its own column it stands before the card that was at the place', () => {
    expect(ids(withCard(CARDS, 'c', { column: 'todo', index: 0 }))).toBe(
      'c:todo a:todo d:doing b:todo',
    );
    expect(ids(withCard(CARDS, 'a', { column: 'todo', index: 1 }))).toBe(
      'd:doing b:todo a:todo c:todo',
    );
  });
  test('past the end of a column it follows its last card; in an empty one it comes last', () => {
    expect(ids(withCard(CARDS, 'a', { column: 'doing', index: 5 }))).toBe(
      'd:doing a:doing b:todo c:todo',
    );
    expect(ids(withCard(CARDS, 'a', { column: 'done', index: 0 }))).toBe(
      'd:doing b:todo c:todo a:done',
    );
  });
  test('a card that is not there moves nothing, and the list is a new one', () => {
    const next = withCard(CARDS, 'x', { column: 'done', index: 0 });
    expect(ids(next)).toBe(ids(CARDS));
    expect(next).not.toBe(CARDS);
  });
});

describe('the place a key leads to', () => {
  const columns = ['todo', 'doing', 'done'];
  const count = (column: string) => ({ todo: 3, doing: 1, done: 0 })[column] ?? 0;
  const from = { column: 'todo', index: 2 };
  const key = (k: string, place = from, rtl = false) => placeForKey(k, place, columns, count, rtl);
  test('up, down, Home and End stay in the column and stop at its ends', () => {
    expect(key('ArrowUp')).toEqual({ column: 'todo', index: 1 });
    expect(key('ArrowDown')).toBeUndefined();
    expect(key('Home')).toEqual({ column: 'todo', index: 0 });
    expect(key('End')).toBeUndefined();
    expect(key('End', { column: 'todo', index: 0 })).toEqual({ column: 'todo', index: 2 });
  });
  test('left and right go to the column beside, as far down as it has cards', () => {
    expect(key('ArrowRight')).toEqual({ column: 'doing', index: 1 });
    expect(key('ArrowLeft')).toBeUndefined();
    expect(key('ArrowRight', { column: 'doing', index: 0 })).toEqual({ column: 'done', index: 0 });
    expect(key('ArrowRight', { column: 'done', index: 0 })).toBeUndefined();
  });
  test('where text runs to the left, so do the columns', () => {
    expect(key('ArrowLeft', from, true)).toEqual({ column: 'doing', index: 1 });
    expect(key('ArrowRight', from, true)).toBeUndefined();
  });
  test('other keys, and a card of a column that is not shown, go nowhere', () => {
    expect(key('a')).toBeUndefined();
    expect(key('ArrowRight', { column: 'gone', index: 0 })).toBeUndefined();
  });
});

describe('the place under a pointer', () => {
  const boxes = [
    { id: 'todo', left: 0, right: 100, middles: [20, 60, 100] },
    { id: 'doing', left: 110, right: 210, middles: [] },
  ];
  test('is the column it is over, and the gap by the middles of its cards', () => {
    expect(placeAt(boxes, 50, 70)).toEqual({ column: 'todo', index: 2 });
    expect(placeAt(boxes, 150, 500)).toEqual({ column: 'doing', index: 0 });
  });
  test('beside all columns it is the nearest; without columns there is none', () => {
    expect(placeAt(boxes, 107, 0)).toEqual({ column: 'doing', index: 0 });
    expect(placeAt(boxes, -40, 0)).toEqual({ column: 'todo', index: 0 });
    expect(placeAt([], 0, 0)).toBeUndefined();
  });
  test('a gap after the card in its own column counts one less', () => {
    const from = { column: 'todo', index: 0 };
    expect(placeForGap(from, { column: 'todo', index: 2 })).toEqual({ column: 'todo', index: 1 });
    expect(placeForGap(from, { column: 'todo', index: 0 })).toEqual(from);
    expect(placeForGap(from, { column: 'doing', index: 2 })).toEqual({ column: 'doing', index: 2 });
  });
});

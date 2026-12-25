/** The cards of a board after one moved. */
import { describe, expect, test } from 'bun:test';

import { withCard } from '../../../packages/ui/jsx/lib/boardPlaces';

const CARDS = [
  { id: 'a', title: 'Milk', column: 'todo' },
  { id: 'd', title: 'Invoice', column: 'doing' },
  { id: 'b', title: 'Plants', column: 'todo' },
  { id: 'c', title: 'Ada', column: 'todo' },
] as const;
const ids = (cards: readonly { id: string; column: string }[]) =>
  cards.map(({ id, column }) => `${id}:${column}`).join(' ');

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

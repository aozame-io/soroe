/** Cards in columns that go to another place or column. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { BoardProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { layOut, point, press as key } from '../../dragPage';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const CARDS = [
  { id: 'a', title: 'Milk', column: 'todo' },
  { id: 'd', title: 'Invoice', column: 'doing' },
  { id: 'b', title: 'Plants', column: 'todo' },
  { id: 'c', title: 'Ada', column: 'todo' },
] as const;
const COLUMNS = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' },
] as const;
type Card = { id: string; title: string; column: string };
type Moved = { id: string; column: string; index: number };
type Props = BoardProps<Card>;
const ids = (cards: readonly { id: string; column: string }[]) =>
  cards.map(({ id, column }) => `${id}:${column}`).join(' ');

/** A board in an app that keeps the cards. */
function board(more: Partial<Props> = {}) {
  const onMove = mock((_items: Card[], _to: Moved): void => undefined);
  function Tasks() {
    const [items, setItems] = useState<readonly Card[]>(CARDS);
    const props: Props = {
      label: 'Tasks',
      columns: COLUMNS,
      items,
      onMove: (next, to) => {
        setItems(next);
        onMove(next, to);
      },
      ...more,
    };
    return jsx(ui.Board<Card>, props);
  }
  draw(Tasks, {});
  return onMove;
}

describe('the board', () => {
  const titles = (column: string) =>
    [...named(column).querySelectorAll('li')].map((el) => el.textContent);

  test('is a group of columns, each a group with its title, its count and its cards', () => {
    board();
    expect(named('Tasks').getAttribute('role')).toBe('group');
    expect(all('.soroe-column').map((el) => el.getAttribute('aria-label'))).toEqual([
      'To do',
      'Doing',
      'Done',
    ]);
    expect(all('.soroe-count').map((el) => el.textContent)).toEqual(['3', '1', '0']);
    expect(titles('To do')).toEqual(['Milk', 'Plants', 'Ada']);
    expect(titles('Done')).toEqual([]);
  });
  test('the arrows on a handle move the card and say where it is now', async () => {
    const onMove = board();
    expect(key(named('Move Milk'), 'a').defaultPrevented).toBe(false);
    expect(key(named('Move Milk'), 'ArrowRight', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(key(named('Move Milk'), 'ArrowUp').defaultPrevented).toBe(true); // it is the first
    expect(onMove).not.toHaveBeenCalled();
    key(named('Move Milk'), 'ArrowDown');
    expect(ids(onMove.mock.calls[0]?.[0] ?? [])).toBe('d:doing b:todo a:todo c:todo');
    expect(onMove.mock.calls[0]?.[1]).toEqual({ id: 'a', column: 'todo', index: 1 });
    await flush(20);
    expect(one('[role="status"]').textContent).toBe('Milk, To do, 2 of 3');
    key(named('Move Milk'), 'ArrowRight');
    expect(onMove.mock.calls[1]?.[1]).toEqual({ id: 'a', column: 'doing', index: 1 });
    await flush(20);
    expect(one('[role="status"]').textContent).toBe('Milk, Doing, 2 of 2');
    expect(titles('Doing')).toEqual(['Invoice', 'Milk']);
  });
  test('a press on the handle shows buttons; those that lead nowhere are off', async () => {
    const onMove = board({
      moveLabel: (title: string) => `Grab ${title}`,
      moveToLabel: (column: string) => `To ${column}`,
      upLabel: 'Higher',
      downLabel: 'Lower',
      movedText: (title: string, column: string) => `${title} in ${column}`,
    });
    const handle = named('Grab Milk');
    handle.click();
    await flush();
    expect(handle.getAttribute('aria-pressed')).toBe('true');
    const buttons = all('.soroe-buttons button');
    expect(buttons.map((el) => el.getAttribute('aria-label'))).toEqual([
      'To To do',
      'Higher',
      'Lower',
      'To Doing',
    ]);
    expect(buttons.map((el) => el.getAttribute('aria-disabled'))).toEqual([
      'true',
      'true',
      null,
      null,
    ]);
    buttons[0]?.click();
    buttons[1]?.click();
    expect(onMove).not.toHaveBeenCalled();
    buttons[2]?.click();
    await flush(20);
    expect(one('[role="status"]').textContent).toBe('Milk in To do');
    named('To Doing').click();
    await flush(20);
    expect(onMove.mock.calls.map(([, to]) => to)).toEqual([
      { id: 'a', column: 'todo', index: 1 },
      { id: 'a', column: 'doing', index: 1 },
    ]);
    expect(one('[role="status"]').textContent).toBe('Milk in Doing');
    expect(key(named('Grab Milk'), 'Escape').defaultPrevented).toBe(true);
    await flush();
    expect(all('.soroe-buttons')).toEqual([]);
    expect(key(named('Grab Milk'), 'Escape').defaultPrevented).toBe(false);
    named('Grab Milk').click();
    await flush();
    named('Grab Milk').click();
    await flush();
    expect(all('.soroe-buttons')).toEqual([]);
  });
  test('the button that had the focus has it again in the other column', async () => {
    board();
    named('Move Ada').click();
    await flush();
    const next = named('Move to Doing');
    next.focus();
    next.click();
    await flush(60);
    expect(titles('Doing')).toEqual(['Invoice', 'Ada']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Move to Done');
    named('Move Ada').focus();
    key(named('Move Ada'), 'ArrowLeft');
    await flush(60);
    expect(titles('To do')).toEqual(['Milk', 'Ada', 'Plants']);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Move Ada');
  });
  test('what a card shows is up to `children`', () => {
    board({ children: ({ title }: Card) => `# ${title}` });
    expect(titles('Doing')).toEqual(['# Invoice']);
  });
});

describe('a card that is dragged', () => {
  let undo = (): void => undefined;
  beforeEach(() => {
    undo = layOut();
  });
  afterEach(() => undo());
  const start = () => {
    const onMove = board();
    for (const [i, list] of all('.soroe-cards').entries())
      list.dataset['at'] = `${i * 100},40,90,200`;
    return onMove;
  };
  const over = () => all('[data-drag-over]').map((el) => el.dataset['dragList']);
  /** The cards as the user sees them now, the room as `_`. */
  const seen = (column: string) =>
    [...named(column).querySelectorAll<HTMLElement>('li:not([data-dragging])')]
      .map((el) => (el.dataset['dragRoom'] === undefined ? el.textContent : '_'))
      .join(' ');
  test('the others make way for it, and it goes there when it is let go', async () => {
    const onMove = start();
    await point('down', [10, 45], {}, named('Move Milk'));
    await point('move', [12, 46]);
    expect(over()).toEqual([]);
    await point('move', [30, 75]);
    expect([over(), seen('To do')]).toEqual([['todo'], 'Plants _ Ada']);
    await point('move', [240, 60]);
    expect([over(), seen('To do'), seen('Done')]).toEqual([['done'], 'Plants Ada', '_']);
    // Far below a short column is still that column
    await point('move', [150, 900]);
    expect([over(), seen('Doing')]).toEqual([['doing'], 'Invoice _']);
    await point('up', [150, 900]);
    await flush(20);
    expect(onMove.mock.calls.map(([, to]) => to)).toEqual([{ id: 'a', column: 'doing', index: 1 }]);
    expect(all('[data-dragging], [data-drag-over], [data-drag-own]')).toEqual([]);
    expect(one('[role="status"]').textContent).toBe('Milk, Doing, 2 of 2');
  });
  test('Escape puts it back; another button of the mouse drags nothing', async () => {
    const onMove = start();
    await point('down', [10, 45], {}, named('Move Milk'));
    await point('move', [150, 60]);
    key(document.body, 'Escape');
    await point('up', [150, 60]);
    await point('down', [10, 45], { button: 2 }, named('Move Milk'));
    await point('move', [150, 60]);
    await point('up', [150, 60]);
    expect(onMove).not.toHaveBeenCalled();
    expect(seen('To do')).toBe('Milk Plants Ada');
  });
});

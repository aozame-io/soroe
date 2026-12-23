/** Cards in columns that go to another place or column. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { BoardProps } from '../../packages/ui/jsx/index';
import { flush, setupDom } from '../dom';
import { all, clear, draw, named, one } from '../stage';

setupDom();
const { jsx } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../packages/ui/jsx/index');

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
const show = (props: Props): void => draw<Props>(ui.Board<Card>, props);
const ids = (cards: readonly { id: string; column: string }[]) =>
  cards.map(({ id, column }) => `${id}:${column}`).join(' ');

describe('the board', () => {
  const board = (more: Partial<Props> = {}) => {
    const onMove = mock((_items: Card[], _to: Moved): void => undefined);
    show({ label: 'Tasks', columns: COLUMNS, items: CARDS, onMove, ...more });
    return onMove;
  };
  const key = (el: HTMLElement, k: string, more: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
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
    const handle = named('Move Milk');
    expect([key(handle, 'ArrowDown'), key(handle, 'a'), key(handle, 'ArrowUp')]).toEqual([
      true,
      false,
      true,
    ]);
    expect(key(handle, 'ArrowRight', { ctrlKey: true })).toBe(false);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(ids(onMove.mock.calls[0]?.[0] ?? [])).toBe('d:doing b:todo a:todo c:todo');
    expect(onMove.mock.calls[0]?.[1]).toEqual({ id: 'a', column: 'todo', index: 1 });
    await flush();
    expect(one('[role="status"]').textContent).toBe('Milk, To do, 2 of 3');
    key(handle, 'ArrowRight');
    expect(onMove.mock.calls[1]?.[1]).toEqual({ id: 'a', column: 'doing', index: 0 });
    await flush();
    expect(one('[role="status"]').textContent).toBe('Milk, Doing, 1 of 2');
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
    buttons[3]?.click();
    expect(onMove.mock.calls.map(([, to]) => to)).toEqual([
      { id: 'a', column: 'todo', index: 1 },
      { id: 'a', column: 'doing', index: 0 },
    ]);
    await flush();
    expect(one('[role="status"]').textContent).toBe('Milk in Doing');
    expect(key(handle, 'Escape')).toBe(true);
    await flush();
    expect(all('.soroe-buttons')).toEqual([]);
    expect(key(handle, 'Escape')).toBe(false);
    handle.click();
    await flush();
    handle.click();
    await flush();
    expect(all('.soroe-buttons')).toEqual([]);
  });
  test('the button that had the focus has it again in the other column', async () => {
    function Tasks() {
      const [items, setItems] = useState<readonly Card[]>(CARDS);
      const props: Props = { label: 'Tasks', columns: COLUMNS, items, onMove: setItems };
      return jsx(ui.Board<Card>, props);
    }
    draw(Tasks, {});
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
  const pointer = (type: string, clientX: number, clientY: number, button = 0) =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
      button,
      clientX,
      clientY,
    });
  const place = (): void => {
    for (const [i, column] of all('.soroe-column').entries()) {
      column.getBoundingClientRect = () => new DOMRect(i * 100, 0, 90, 300);
      for (const [j, card] of [...column.querySelectorAll('li')].entries())
        card.getBoundingClientRect = () => new DOMRect(i * 100, 40 + j * 40, 90, 30);
    }
  };
  const start = () => {
    const onMove = mock((_items: Card[], _to: Moved): void => undefined);
    show({ label: 'Tasks', columns: COLUMNS, items: CARDS, onMove });
    place();
    return onMove;
  };
  test('shows where it would go, and goes there when it is let go', async () => {
    const onMove = start();
    const handle = named('Move Milk');
    handle.dispatchEvent(pointer('pointerdown', 10, 50));
    dispatchEvent(pointer('pointermove', 12, 51));
    await flush();
    expect(all('.is-dragged')).toEqual([]);
    dispatchEvent(pointer('pointermove', 30, 110));
    await flush();
    place();
    expect(one('.is-dragged').textContent).toBe('Milk');
    expect(one('.is-before').textContent).toBe('Ada');
    expect(one('.is-over').getAttribute('aria-label')).toBe('To do');
    dispatchEvent(pointer('pointermove', 30, 290));
    await flush();
    place();
    expect(one('.is-after').textContent).toBe('Ada');
    dispatchEvent(pointer('pointermove', 240, 20));
    await flush();
    place();
    expect(one('.is-into').parentElement?.getAttribute('aria-label')).toBe('Done');
    dispatchEvent(pointer('pointerup', 150, 20));
    await flush();
    expect(onMove.mock.calls[0]?.[1]).toEqual({ id: 'a', column: 'doing', index: 0 });
    expect(all('.is-dragged, .is-over')).toEqual([]);
    // The click that follows a drag does not open the buttons
    handle.click();
    await flush();
    expect(all('.soroe-buttons')).toEqual([]);
  });
  test('down in its own column, the hole it leaves is counted', async () => {
    const onMove = start();
    named('Move Milk').dispatchEvent(pointer('pointerdown', 10, 50));
    dispatchEvent(pointer('pointermove', 10, 290));
    dispatchEvent(pointer('pointerup', 10, 290));
    await flush();
    expect(onMove.mock.calls[0]?.[1]).toEqual({ id: 'a', column: 'todo', index: 2 });
  });
  test('another button of the mouse drags nothing; a board that goes away stops following', async () => {
    const onMove = start();
    named('Move Milk').dispatchEvent(pointer('pointerdown', 10, 50, 2));
    dispatchEvent(pointer('pointermove', 150, 20));
    dispatchEvent(pointer('pointerup', 150, 20));
    named('Move Milk').dispatchEvent(pointer('pointerdown', 10, 50));
    clear();
    dispatchEvent(pointer('pointermove', 150, 20));
    dispatchEvent(pointer('pointerup', 150, 20));
    await flush();
    expect(onMove).not.toHaveBeenCalled();
  });
});

/** What moves and what is moved: the tree, the list in order, long lists, tooltips. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { followDrag, gapAt } from '../../../packages/ui/jsx/lib/reorder';
import type { TreeItem } from '../../../packages/ui/jsx/treeNav';
import { open, standInForPopovers } from '../../chooseLists';
import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { holdTooltip } = await import('../../../packages/ui/jsx/lib/tooltip');

beforeEach(standInForPopovers);
afterEach(clear);

const key = (el: EventTarget, name: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const init = { key: name, bubbles: true, cancelable: true, ...more };
  const event = new KeyboardEvent('keydown', init);
  el.dispatchEvent(event);
  return event;
};
const SHORTCUTS = [{ altKey: true }, { ctrlKey: true }, { metaKey: true }];

describe('a tree', () => {
  const items = [
    { id: 'src', title: 'src', children: [{ id: 'x', title: 'x.ts' }] },
    { id: 'readme', title: 'README' },
  ];
  const plain = { label: 'Files', children: undefined };
  const drawTree = (more: { expanded?: string[]; selected?: string } = {}) => {
    const [onExpand, onSelect] = [mock(), mock()];
    draw(ui.Tree<TreeItem>, { ...plain, items, expanded: [], onExpand, onSelect, ...more });
    return { onExpand, onSelect };
  };
  const rows = (): HTMLElement[] => all('[role="treeitem"]');
  const only = (is: (el: HTMLElement) => boolean): (string | null)[] =>
    rows()
      .filter(is)
      .map((el) => el.textContent);
  test('shows what is chosen, what is open and what can be opened', () => {
    drawTree({ expanded: ['src'], selected: 'x' });
    expect(only((el) => el.classList.contains('is-selected'))).toEqual(['x.ts']);
    expect(only((el) => el.getAttribute('aria-selected') === 'true')).toEqual(['x.ts']);
    expect(only((el) => el.querySelector('.is-open') !== null)).toEqual(['src']);
    expect(only((el) => el.querySelector('[class*="arrow"] svg') !== null)).toEqual(['src']);
    expect(only((el) => el.tabIndex === 0)).toEqual(['x.ts']); // what the Tab key comes to
  });
  test('only what has something in it opens', () => {
    const { onExpand, onSelect } = drawTree();
    rows()[1]?.click();
    expect(onExpand).not.toHaveBeenCalled();
    rows()[0]?.click();
    expect(onExpand.mock.calls).toEqual([[['src'], 'src']]);
    expect(onSelect.mock.calls).toEqual([['readme'], ['src']]);
  });
  test('moving opens nothing, and the focus is not taken without a key', async () => {
    const { onExpand } = drawTree();
    expect(document.activeElement).toBe(document.body);
    expect(key(one('[role="tree"]'), 'ArrowDown').defaultPrevented).toBe(true);
    await waitFor(() => document.activeElement?.textContent === 'README');
    expect(key(one('[role="tree"]'), 'ArrowRight').defaultPrevented).toBe(true);
    expect(onExpand).not.toHaveBeenCalled();
  });
  test('leaves the shortcuts, and an empty one leaves every key', () => {
    drawTree();
    SHORTCUTS.forEach((more) => {
      expect(key(one('[role="tree"]'), 'ArrowDown', more).defaultPrevented).toBe(false);
    });
    const nothing = { items: [], expanded: [], onExpand: mock(), onSelect: mock() };
    draw(ui.Tree<TreeItem>, { ...plain, ...nothing });
    expect(key(one('[role="tree"]'), 'Enter').defaultPrevented).toBe(false);
    expect(nothing.onSelect).not.toHaveBeenCalled();
  });
});

describe('a list that is put in order', () => {
  type Item = { id: string; title: string };
  const words = {
    label: 'Order',
    upLabel: 'Up',
    downLabel: 'Down',
    moveLabel: (title: string) => `Move ${title}`,
    movedText: (title: string) => title,
    children: ({ title }: Item) => title,
  };
  const items = ['a', 'b', 'c'].map((id) => ({ id, title: id }));
  const picked = (): (string | null)[] =>
    all('[aria-pressed="true"]').map((el) => el.getAttribute('aria-label'));
  test('a press on the handle, also with the keyboard, shows its buttons and hides them', async () => {
    draw(ui.SortableList<Item>, { ...words, items, onOrder: mock() });
    expect(picked()).toEqual([]);
    named('Move b').click();
    await waitFor(() => picked().length === 1);
    expect(picked()).toEqual(['Move b']);
    named('Move b').click(); // from the keys: no pointer went down
    await waitFor(() => picked().length === 0);
    expect(all('[aria-label="Up"]')).toEqual([]);
  });
  test('leaves the shortcuts', () => {
    const onOrder = mock();
    draw(ui.SortableList<Item>, { ...words, items, onOrder });
    SHORTCUTS.forEach((more) => {
      expect(key(named('Move a'), 'ArrowDown', more).defaultPrevented).toBe(false);
    });
    expect(onOrder).not.toHaveBeenCalled();
  });
  test('an item goes past the middle of another one, not before', () => {
    const onOrder = mock();
    draw(ui.SortableList<Item>, { ...words, items, onOrder });
    all('li').forEach((row, i) => {
      row.getBoundingClientRect = () => new DOMRect(0, i * 30, 100, 30);
    });
    const drag = (to: number): void => {
      const point = (kind: string, clientY: number, on: EventTarget): boolean =>
        on.dispatchEvent(Object.assign(new Event(kind, { bubbles: true }), { clientY, button: 0 }));
      point('pointerdown', 5, named('Move a'));
      point('pointermove', to, globalThis);
      point('pointerup', to, globalThis);
    };
    drag(44); // the middle of the second one is at 45
    expect(onOrder).not.toHaveBeenCalled();
    drag(46);
    const order = onOrder.mock.calls.map(([now]) => (now as typeof items).map(({ id }) => id));
    expect(order).toEqual([['b', 'a', 'c']]);
    expect(gapAt([10, 20], 10)).toBe(0);
  });
  test('the focus stays with the item, and not when the user went on', async () => {
    const after = document.createElement('button');
    document.body.append(after);
    const show = (...ids: string[]): void =>
      draw(ui.SortableList<Item>, {
        ...words,
        items: ids.map((id) => ({ id, title: id })),
        onOrder: mock(),
      });
    show('a', 'b', 'c');
    named('Move a').focus();
    key(named('Move a'), 'ArrowDown');
    named('Move a').blur(); // as in a browser that loses it when the row moves
    show('b', 'a', 'c');
    await waitFor(() => document.activeElement === named('Move a'));
    key(named('Move a'), 'ArrowDown');
    after.focus();
    show('b', 'c', 'a');
    await waitFor(() => all('li')[2]?.textContent === 'a');
    await Bun.sleep(50);
    expect(document.activeElement).toBe(after);
    after.remove();
  });

  const follow = () => {
    const on = { move: mock(), drop: mock(), stop: mock() };
    return { on, stop: followDrag(0, on) };
  };
  const point = (kind: string, clientY = 0): boolean =>
    dispatchEvent(Object.assign(new Event(kind), { clientY }));
  test('Escape ends a drag before the dialog around it hears of it', () => {
    const { on } = follow();
    const around = mock((_event: Event): void => undefined);
    document.addEventListener('keydown', around);
    const escape = (): boolean => key(document.body, 'Escape').defaultPrevented;
    expect(escape()).toBe(false); // nothing is dragged yet
    point('pointermove', 4);
    expect(on.move).not.toHaveBeenCalled(); // the hand is never quite still
    point('pointermove', 5);
    expect(key(document.body, 'x').defaultPrevented).toBe(false);
    expect([on.stop.mock.calls.length, around.mock.calls.length]).toEqual([0, 2]);
    expect(escape()).toBe(true);
    expect([on.stop.mock.calls.length, around.mock.calls.length]).toEqual([1, 2]);
    expect(escape()).toBe(false); // the next one is for the dialog
    document.removeEventListener('keydown', around);
    point('pointerup', 9);
    expect(on.drop).not.toHaveBeenCalled();
  });
  test('a pointer that the browser takes away ends it too', () => {
    const { on } = follow();
    point('pointermove', 9);
    point('pointercancel');
    point('pointermove', 20);
    expect([on.move, on.drop, on.stop].map((is) => is.mock.calls.length)).toEqual([1, 0, 1]);
  });
});

test('a long list says which item of how many', () => {
  const items = Array.from({ length: 50 }, (_, i) => ({ id: `i${String(i)}` }));
  const props = { label: 'Lines', items, itemHeight: 20, height: 40 };
  draw(ui.VirtualList, { ...props, children: ({ id }: { id: string }) => id });
  const [first] = all('[role="list"] > [role="listitem"]');
  expect(['posinset', 'setsize'].map((name) => first?.getAttribute(`aria-${name}`))).toEqual([
    '1',
    '50',
  ]);
});

describe('a tooltip', () => {
  const make = (html: string) => {
    const anchor = document.createElement('span');
    anchor.innerHTML = html;
    document.body.append(anchor);
    return { anchor, letGo: holdTooltip(anchor) };
  };
  const WITH = '<button>x</button><i role="tooltip">tip</i>';
  const show = async (anchor: HTMLElement): Promise<void> => {
    anchor.dispatchEvent(new Event('pointerenter'));
    await waitFor(() => open.size === 1);
  };
  test('without words there is nothing to hold, and nothing to let go', () => {
    const { anchor, letGo } = make('<button>x</button>');
    expect(letGo).not.toThrow();
    anchor.remove();
  });
  test('Escape is for it alone, and it stops following its control', async () => {
    const { anchor, letGo } = make(WITH);
    const tip = anchor.querySelector('i');
    const around = mock((_event: Event): void => undefined);
    anchor.addEventListener('keydown', around);
    await show(anchor);
    expect(tip?.style.top).not.toBe('');
    expect(key(anchor, 'Escape').defaultPrevented).toBe(true);
    expect([open.size, around.mock.calls.length]).toEqual([0, 0]);
    if (tip !== null) tip.style.top = '1px';
    dispatchEvent(new Event('resize'));
    expect(tip?.style.top).toBe('1px');
    expect(key(anchor, 'Escape').defaultPrevented).toBe(false);
    expect(around).toHaveBeenCalledTimes(1);
    letGo();
    anchor.remove();
  });
  test('a click means that it is not needed any more', async () => {
    const { anchor, letGo } = make(WITH);
    await show(anchor);
    anchor.click();
    expect(open.size).toBe(0);
    anchor.dispatchEvent(new Event('pointerenter'));
    anchor.click();
    await Bun.sleep(450);
    expect(open.size).toBe(0);
    letGo();
    anchor.remove();
  });
});

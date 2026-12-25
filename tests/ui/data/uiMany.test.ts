/** The components for a lot of things: the table, the tree and the long list. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import type { TreeItem } from '../../../packages/ui/jsx/treeNav';
import { get, press } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');
const { visibleRange } = await import('../../../packages/ui/jsx/lib/visibleRange');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const tick = (label: string, checked: boolean): void => {
  const box = get(`input[aria-label="${label}"]`) as HTMLInputElement;
  box.checked = checked;
  box.dispatchEvent(new Event('change', { bubbles: true }));
};

describe('a data table', () => {
  type Row = { id: string; size: number };
  const rows: Row[] = [
    { id: 'a', size: 1 },
    { id: 'b', size: 2 },
  ];
  const columns = [
    { id: 'name', title: 'Name', sortable: true, cell: ({ id }: Row) => id.toUpperCase() },
    { id: 'size', title: 'Size', end: true, cell: ({ size }: Row) => String(size) },
  ];
  const table = { label: 'Files', columns, rows };

  test('one press sorts up, the next one down', async () => {
    const onSort = mock((_sort: unknown): void => undefined);
    await draw(jsx(ui.DataTable<Row>, { ...table, onSort }));
    expect(all('[aria-sort]')).toEqual([]);
    get('th button').click();
    await draw(
      jsx(ui.DataTable<Row>, {
        ...table,
        onSort,
        sort: { column: 'name', direction: 'ascending' },
      }),
    );
    expect(get('th[aria-sort="ascending"]').textContent).toBe('Name');
    get('th button').click();
    expect(onSort.mock.calls).toEqual([
      [{ column: 'name', direction: 'ascending' }],
      [{ column: 'name', direction: 'descending' }],
    ]);
    expect(all('tbody th').map((el) => el.textContent)).toEqual(['A', 'B']);
    expect(all('input')).toEqual([]);
  });

  test('what is chosen on another page stays chosen', async () => {
    const onSelect = mock();
    const props = { ...table, onSelect, selected: ['z', 'a'], selectAllLabel: 'All' };
    await draw(jsx(ui.DataTable<Row>, props));
    const box = get('input[aria-label="All"]') as HTMLInputElement;
    expect([box.checked, box.indeterminate]).toEqual([false, true]);
    tick('All', true);
    tick('All', false);
    tick('b', true);
    tick('a', false);
    expect(onSelect.mock.calls).toEqual([[['z', 'a', 'b']], [['z']], [['z', 'a', 'b']], [['z']]]);
  });

  test('with no rows, it says so over the whole width', async () => {
    const props = { ...table, rows: [], onSelect: mock(), empty: 'Nothing' };
    await draw(jsx(ui.DataTable<Row>, props));
    expect(get('tbody td').textContent).toBe('Nothing');
    expect(get('tbody td').getAttribute('colspan')).toBe('3');
  });
});

describe('a tree', () => {
  const items = [
    {
      id: 'src',
      title: 'src',
      icon: 'folder' as const,
      children: [
        { id: 'lib', title: 'lib', children: [{ id: 'x', title: 'x.ts' }] },
        { id: 'y', title: 'y.ts' },
      ],
    },
    { id: 'none', title: 'none', children: [] },
    { id: 'readme', title: 'README' },
  ];
  const drawTree = async (first: string[]) => {
    const onSelect = mock();
    const App = () => {
      const [expanded, setExpanded] = useState(first);
      return jsx(ui.Tree<TreeItem>, {
        children: undefined,
        label: 'Files',
        items,
        expanded,
        onExpand: (now) => {
          setExpanded(now);
        },
        onSelect,
      });
    };
    await draw(jsx(App, {}));
    return onSelect;
  };
  const shown = () => all('[role="treeitem"]').map((el) => el.textContent);
  const at = () => get('[role="treeitem"][tabindex="0"]').textContent;
  const tree = () => get('[role="tree"]');

  test('says how deep an item is, and which one of how many', async () => {
    await drawTree(['src', 'lib']);
    expect(shown()).toEqual(['src', 'lib', 'x.ts', 'y.ts', 'none', 'README']);
    const place = all('[role="treeitem"]').map((el) =>
      ['level', 'posinset', 'setsize'].map((name) => el.getAttribute(`aria-${name}`)).join(' '),
    );
    expect(place).toEqual(['1 1 3', '2 1 2', '3 1 1', '2 2 2', '1 2 3', '1 3 3']);
    expect(all('[role="treeitem"]').map((el) => el.getAttribute('aria-expanded'))).toEqual([
      'true',
      'true',
      null,
      null,
      'false',
      null,
    ]);
  });
  test('to the side it opens and goes in, back it closes and goes out', async () => {
    await drawTree([]);
    await press(tree(), 'ArrowLeft', 'ArrowUp');
    expect(at()).toBe('src');
    await press(tree(), 'ArrowRight');
    expect([shown().length, at()]).toEqual([5, 'src']);
    await press(tree(), 'ArrowRight', 'ArrowDown', 'ArrowRight');
    expect(at()).toBe('y.ts');
    expect(document.activeElement?.textContent).toBe('y.ts');
    await press(tree(), 'ArrowLeft', 'ArrowLeft');
    expect([shown().length, at()]).toEqual([3, 'src']);
    await press(tree(), 'End', 'ArrowDown');
    expect(at()).toBe('README');
    await press(tree(), 'ArrowUp', 'ArrowRight', 'ArrowRight');
    expect(at()).toBe('none'); // open, with nothing in it
  });
  test('letters, Enter and the pointer', async () => {
    const onSelect = await drawTree([]);
    await press(tree(), 'r', 'Enter', 'Shift');
    all('[role="treeitem"]')[0]?.click();
    await flush(60);
    expect(onSelect.mock.calls).toEqual([['readme'], ['src']]);
    expect(shown()).toHaveLength(5);
    expect(at()).toBe('src');
  });
  test('from right to left, the arrows to the sides are turned', async () => {
    await drawTree([]);
    tree().style.direction = 'rtl';
    await press(tree(), 'ArrowLeft');
    expect(shown()).toHaveLength(5);
    await press(tree(), 'ArrowRight');
    expect(shown()).toHaveLength(3);
  });
});

describe('a long list', () => {
  test('draws what is in sight, and some more', () => {
    const list = { height: 100, itemHeight: 20, count: 1000 };
    expect(visibleRange({ ...list, top: 0 })).toEqual([0, 9]);
    expect(visibleRange({ ...list, top: 1010 })).toEqual([46, 60]);
    expect(visibleRange({ ...list, top: -50 })).toEqual([0, 9]);
    expect(visibleRange({ ...list, top: 99_999 })).toEqual([991, 1000]);
    expect(visibleRange({ ...list, top: 500, count: 2 })).toEqual([0, 2]);
    expect(visibleRange({ ...list, top: 0, count: 0 })).toEqual([0, 0]);
  });
  test('the item with the focus stays, also out of sight', async () => {
    const items = Array.from({ length: 100 }, (_, i) => ({ id: String(i) }));
    const props = { label: 'Lines', items, itemHeight: 20, height: 100 };
    await draw(
      jsx(ui.VirtualList<{ id: string }>, {
        ...props,
        children: ({ id }) => jsx('button', { children: id }),
      }),
    );
    const names = () => all('[role="listitem"]').map((el) => el.textContent);
    expect(names()).toHaveLength(9);
    const button = get('button');
    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    get('[role="region"]').scrollTop = 1000;
    get('[role="region"]').dispatchEvent(new Event('scroll'));
    await flush(60);
    expect(names().slice(0, 2)).toEqual(['0', '46']);
    button.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await flush(60);
    expect(names()[0]).toBe('46');
    render(null, document.body);
    await flush(60);
    expect(names()).toEqual([]);
  });
});

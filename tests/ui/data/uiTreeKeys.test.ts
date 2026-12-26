/** The tree: what it says to screen readers, and its keys. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import type { TreeItem } from '../../../packages/ui/jsx/treeNav';
import { get, press } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/soroe');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const all = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];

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

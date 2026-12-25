/** A tree with content of its own in the rows, and one with thousands of them. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { TreeItem, TreeRow } from '../../../packages/ui/jsx/soroe';
import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const key = (el: Element, name: string, more: KeyboardEventInit = {}): boolean =>
  !el.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }),
  );
const rows = (): HTMLElement[] => all('[role="treeitem"]');
const row = (id: string): HTMLElement => one(`[data-item="${id}"]`);
/** Puts the focus on a row. The tree listens for it a moment after it was drawn. */
const goInto = (id: string): Promise<void> =>
  waitFor(() => {
    row(id).blur();
    row(id).focus();
    return row(id).tabIndex === 0;
  });

describe('content of its own', () => {
  const items = [
    { id: 'src', title: 'src', children: [{ id: 'x', title: 'x.ts' }] },
    { id: 'readme', title: 'README' },
  ];
  const drawTree = (more: object = {}) => {
    const [onExpand, onSelect, pressed] = [mock(), mock(), mock()];
    const children = ({ item, current }: TreeRow) => [
      jsx('button', {
        id: `name-${item.id}`,
        type: 'button',
        tabIndex: -1,
        onClick: (e: MouseEvent) => {
          pressed(item.id, e.ctrlKey);
        },
        children: item.title,
      }),
      jsx('button', { type: 'button', tabIndex: current ? 0 : -1, children: 'More' }),
    ];
    const props = { label: 'Files', items, expanded: ['src'], onExpand, onSelect, children };
    const nameId = ({ id }: TreeItem): string => `name-${id}`;
    draw(ui.Tree<TreeItem>, { ...props, nameId, ...more });
    return { onExpand, onSelect, pressed };
  };

  test('a button in a row does its own work, by pointer and with Enter', () => {
    const { onSelect, onExpand, pressed } = drawTree();
    one('#name-src').click();
    row('x').focus();
    expect(key(row('x'), 'Enter', { ctrlKey: true })).toBe(true);
    expect(pressed.mock.calls).toEqual([
      ['src', false],
      ['x', true],
    ]);
    expect(onSelect).not.toHaveBeenCalled();
    expect(onExpand).not.toHaveBeenCalled();
    // Beside the buttons, the row is pressed
    row('readme').click();
    expect(onSelect.mock.calls).toEqual([['readme']]);
  });

  test('Enter on a second button is for that button, the arrows go on from its row', () => {
    drawTree();
    const more = row('src').querySelectorAll('button')[1];
    if (more === undefined) throw new Error('no second button');
    expect(key(more, 'Enter')).toBe(false);
    expect(key(more, 'ArrowDown')).toBe(true);
    expect(document.activeElement).toBe(row('x'));
  });

  test('a row has the name it is told, and only the current one has tab stops', async () => {
    drawTree();
    expect(row('x').getAttribute('aria-labelledby')).toBe('name-x');
    await goInto('x');
    expect(all('[tabindex="0"]').map((el) => el.closest('li')?.dataset['item'])).toEqual([
      'x',
      'x',
    ]);
  });

  test('another choice takes the Tab key with it', async () => {
    drawTree();
    await goInto('x');
    drawTree({ selected: 'readme' });
    expect(row('readme').tabIndex).toBe(0);
    expect(row('x').tabIndex).toBe(-1);
  });

  test('without onExpand all stays open, and the arrow goes out at once', () => {
    drawTree({ onExpand: undefined });
    row('x').focus();
    key(row('x'), 'ArrowLeft');
    expect(document.activeElement).toBe(row('src'));
    key(row('src'), 'ArrowLeft');
    expect(rows()).toHaveLength(3);
  });

  test('letters can be left to shortcuts', () => {
    drawTree({ letters: false });
    expect(key(row('src'), 'r')).toBe(false);
    drawTree();
    expect(key(row('src'), 'r')).toBe(true);
    expect(document.activeElement).toBe(row('readme'));
  });
});

describe('thousands of rows', () => {
  const items = Array.from({ length: 1000 }, (_, i) => ({
    id: `i${String(i)}`,
    title: `item ${i}`,
  }));
  const props = { children: undefined, label: 'Many', items, expanded: [] };

  test('the first ones come at once, and the others after them', async () => {
    draw(ui.Tree<TreeItem>, props);
    expect(rows().length).toBeLessThan(200);
    expect(one('[role="tree"]').getAttribute('aria-busy')).toBe('true');
    const [first] = rows();
    await waitFor(() => rows().length === 1000);
    expect(rows()[0]).toBe(first as HTMLElement);
    expect(rows().map((el) => el.dataset['item'])).toEqual(items.map(({ id }) => id));
    expect(one('[role="tree"]').hasAttribute('aria-busy')).toBe(false);
    expect(all('[role="none"]')).toEqual([]);
  });

  test('the chosen one is there from the start, and a key reaches one that is not', async () => {
    draw(ui.Tree<TreeItem>, { ...props, selected: 'i600' });
    expect(row('i600').tabIndex).toBe(0);
    row('i600').focus();
    key(row('i600'), 'End');
    await waitFor(() => document.activeElement?.textContent === 'item 999');
  });
});

describe('folders whose content is on its way, or did not come', () => {
  type State = Pick<TreeItem, 'loading' | 'error' | 'children'>;
  const inDocs = (state: State): TreeItem[] => [
    { id: 'docs', title: 'Docs', children: [], ...state },
    { id: 'readme', title: 'README' },
  ];
  const drawFolder = (state: State, more: object = {}) => {
    const [onExpand, onSelect, onRetryItem] = [mock(), mock(), mock()];
    const props = { label: 'Files', items: inDocs(state), expanded: ['docs'], children: undefined };
    draw(ui.Tree<TreeItem>, { ...props, onExpand, onSelect, onRetryItem, ...more });
    return { onExpand, onSelect, onRetryItem };
  };
  const status = (): string => one('[role="status"]').textContent.trim();
  const sizes = (): (string | null)[] => rows().map((el) => el.getAttribute('aria-setsize'));

  test('the words show in the open folder, after what is there, and are no row', () => {
    drawFolder({ loading: true, children: [{ id: 'a', title: 'a.md' }] });
    expect(row('docs').getAttribute('aria-busy')).toBe('true');
    expect(row('a').nextElementSibling?.textContent).toBe('Loading');
    expect(row('a').nextElementSibling?.getAttribute('role')).toBe('none');
    expect(rows().map((el) => el.dataset['item'])).toEqual(['docs', 'a', 'readme']);
    expect(status()).toBe('Docs: Loading');
    row('a').focus();
    key(row('a'), 'ArrowDown');
    expect(document.activeElement).toBe(row('readme'));
  });

  test('a closed folder says nothing, and a text says something else than Loading', () => {
    drawFolder({ loading: 'Fetching' }, { expanded: [] });
    expect(one('[role="tree"]').textContent).toBe('DocsREADME');
    expect(status()).toBe('');
    drawFolder({ loading: 'Fetching' });
    expect(status()).toBe('Docs: Fetching');
  });

  test('a failure is a row: the arrows reach it, and Enter tries again and goes to the folder', () => {
    const { onRetryItem, onSelect, onExpand } = drawFolder({ loading: true, error: 'No answer.' });
    const failed = row('failed:docs');
    expect(row('docs').hasAttribute('aria-busy')).toBe(false);
    expect([failed.getAttribute('aria-level'), sizes()]).toEqual(['2', ['2', '1', '2']]);
    expect(failed.querySelector('button')?.tabIndex).toBe(-1);
    row('docs').focus();
    key(row('docs'), 'ArrowRight');
    expect(document.activeElement).toBe(failed);
    // Nothing in it to open, and no name to type
    key(failed, 'ArrowRight');
    key(failed, 'N');
    expect(document.activeElement).toBe(failed);
    key(failed, 'Enter');
    expect(onRetryItem.mock.calls).toEqual([['docs']]);
    expect(document.activeElement).toBe(row('docs'));
    key(row('docs'), 'ArrowRight');
    key(failed, 'ArrowLeft');
    expect(document.activeElement).toBe(row('docs'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(onExpand).not.toHaveBeenCalled();
  });

  test('without a way to try again, a press on the failure does nothing', () => {
    const { onSelect, onExpand } = drawFolder({ error: 'No answer.' }, { onRetryItem: undefined });
    const failed = row('failed:docs');
    expect(failed.textContent).toBe('No answer.');
    failed.click();
    key(failed, 'Enter');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onExpand).not.toHaveBeenCalled();
  });

  test('the newest onRetryItem is called, and a new one does not draw the rows again', async () => {
    const children = mock(({ item }: TreeRow) => item.title);
    const [first, second] = [mock(), mock()];
    const props = { label: 'Files', items: inDocs({ error: 'No answer.' }), expanded: ['docs'] };
    draw(ui.Tree<TreeItem>, { ...props, children, onRetryItem: first });
    const times = children.mock.calls.length;
    draw(ui.Tree<TreeItem>, { ...props, children, onRetryItem: second });
    expect(children.mock.calls).toHaveLength(times);
    await waitFor(() => {
      one('button').click();
      return second.mock.calls.length > 0;
    });
    expect(second).toHaveBeenCalledWith('docs');
  });

  test('what came takes the place of the words', () => {
    drawFolder({ loading: true });
    drawFolder({ children: [{ id: 'a', title: 'a.md' }] });
    expect(one('[role="tree"]').textContent).toBe('Docsa.mdREADME');
    expect(status()).toBe('');
  });
});

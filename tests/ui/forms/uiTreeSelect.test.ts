/** One item out of a tree that opens below a field. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { findInTree } = await import('../../../packages/ui/jsx/lib/treePath');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(() => {
  clear();
  shown.clear();
});

const FOLDERS = [
  {
    id: 'docs',
    title: 'Docs',
    children: [
      { id: 'guide', title: 'Guide', children: [{ id: 'parts', title: 'Parts' }] },
      { id: 'install', title: 'Install' },
    ],
  },
  { id: 'pictures', title: 'Pictures', children: [] },
] as const;
const BASE = { 'aria-label': 'Move to', placeholder: 'Choose a folder', items: FOLDERS } as const;
const rows = (): (string | null)[] =>
  all('[role="treeitem"]').map((row) => row.getAttribute('aria-label') ?? row.textContent);
const row = (title: string): HTMLElement => {
  const found = all('[role="treeitem"]').find((each) => each.textContent.startsWith(title));
  if (found === undefined) throw new Error(`no row ${title}`);
  return found;
};
// happy-dom has no popovers: this is what the part uses of them
const shown = new Set<Element>();
beforeEach(() => {
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      shown.add(this);
    },
    hidePopover(this: HTMLElement) {
      shown.delete(this);
    },
  });
});
/** Opens the tree as the browser does for the button. */
const open = async (): Promise<void> => {
  const popup = one('[popover]');
  // The part starts to listen in an effect, which can run late
  await flush(60);
  popup.showPopover();
  Object.assign(popup, { matches: () => shown.has(popup) });
  popup.dispatchEvent(new Event('toggle'));
  await flush(60);
};
const isOpen = (): boolean => shown.has(one('[popover]'));

describe('where an item is in a tree', () => {
  test('the item comes with the ids of those it is in, from the top', () => {
    expect(findInTree(FOLDERS, 'parts')).toEqual({
      item: { id: 'parts', title: 'Parts' },
      above: ['docs', 'guide'],
    });
    expect(findInTree(FOLDERS, 'pictures')?.above).toEqual([]);
  });
  test('an id that is not there, or none, finds nothing', () => {
    expect(findInTree(FOLDERS, 'music')).toBeUndefined();
    expect(findInTree(FOLDERS, undefined)).toBeUndefined();
    expect(findInTree([], 'docs')).toBeUndefined();
  });
});

describe('a field that chooses from a tree', () => {
  test('shows the title of what is chosen, and the placeholder for nothing or for an unknown id', () => {
    draw(ui.TreeSelect, { ...BASE, value: 'install', onChange: () => undefined });
    expect(one('[role="combobox"]').textContent).toBe('Install');
    clear();
    draw(ui.TreeSelect, { ...BASE, value: undefined, onChange: () => undefined });
    expect(one('[role="combobox"]').textContent).toBe('Choose a folder');
    clear();
    draw(ui.TreeSelect, { ...BASE, value: 'music', onChange: () => undefined });
    expect(one('[role="combobox"]').textContent).toBe('Choose a folder');
  });
  test('the button opens the tree by itself and says that it holds a tree', () => {
    draw(ui.TreeSelect, { ...BASE, value: undefined, onChange: () => undefined });
    const button = one('[role="combobox"]');
    const popup = one('[popover]');
    expect([
      button.getAttribute('command'),
      button.getAttribute('commandfor'),
      button.getAttribute('aria-controls'),
    ]).toEqual(['toggle-popover', popup.id, popup.id]);
    expect([
      button.getAttribute('aria-haspopup'),
      button.getAttribute('aria-expanded'),
      button.getAttribute('aria-label'),
    ]).toEqual(['tree', 'false', 'Move to']);
    expect([
      popup.getAttribute('popover'),
      one('[role="tree"]').getAttribute('aria-label'),
    ]).toEqual(['auto', 'Move to']);
  });
  test('the tree takes the placeholder as its name when the field has none', () => {
    draw(ui.TreeSelect, {
      placeholder: 'Choose a folder',
      items: FOLDERS,
      value: undefined,
      onChange: () => undefined,
    });
    expect(one('[role="tree"]').getAttribute('aria-label')).toBe('Choose a folder');
  });
  test('the way to what is chosen is open; with nothing chosen only the top shows', () => {
    draw(ui.TreeSelect, { ...BASE, value: 'parts', onChange: () => undefined });
    expect(rows().length).toBe(5);
    expect(row('Parts').getAttribute('aria-selected')).toBe('true');
    clear();
    draw(ui.TreeSelect, { ...BASE, value: undefined, onChange: () => undefined });
    expect(rows().length).toBe(2);
  });
  test('opening it says so on the button and moves the focus to the row the Tab key reaches', async () => {
    draw(ui.TreeSelect, { ...BASE, value: 'install', onChange: () => undefined });
    await open();
    expect(one('[role="combobox"]').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(row('Install'));
  });
  test('a click on a row chooses it and closes the tree; the one already chosen only closes it', async () => {
    const onChange = mock();
    draw(ui.TreeSelect, { ...BASE, value: 'install', onChange });
    await open();
    row('Guide').click();
    expect(onChange.mock.calls).toEqual([['guide']]);
    expect(isOpen()).toBe(false);
    await open();
    row('Install').click();
    expect(onChange.mock.calls.length).toBe(1);
    expect(isOpen()).toBe(false);
  });
  test('with `leavesOnly`, an item that holds others opens and closes and is not chosen', async () => {
    const onChange = mock();
    draw(ui.TreeSelect, { ...BASE, value: undefined, leavesOnly: true, onChange });
    await open();
    row('Docs').click();
    await flush(60);
    expect(rows().length).toBe(4);
    row('Docs').click();
    await flush(60);
    expect(rows().length).toBe(2);
    row('Pictures').click();
    expect(onChange.mock.calls).toEqual([]);
    expect(isOpen()).toBe(true);
    row('Docs').click();
    await flush(60);
    row('Install').click();
    expect(onChange.mock.calls).toEqual([['install']]);
  });
  test('a field that is wrong, required or off says so', () => {
    draw(ui.TreeSelect, {
      ...BASE,
      id: 'to',
      'aria-describedby': 'why',
      invalid: true,
      required: true,
      disabled: true,
      value: undefined,
      onChange: () => undefined,
    });
    const button = one('[role="combobox"]');
    expect([
      button.id,
      button.getAttribute('aria-describedby'),
      button.getAttribute('aria-invalid'),
      button.getAttribute('aria-required'),
      button.hasAttribute('disabled'),
    ]).toEqual(['to', 'why', 'true', 'true', true]);
    expect(button.className).toContain('is-invalid');
  });
});

describe('folders that are fetched when they are opened', () => {
  const items = [{ id: 'docs', title: 'Docs', children: [], error: 'No answer.' }];
  test.each([true, false])('says once what was opened, with leavesOnly %p', async (leavesOnly) => {
    const [onExpand, onRetryItem, onChange] = [mock(), mock(), mock()];
    const more = { items, leavesOnly, onExpand, onRetryItem, onChange };
    draw(ui.TreeSelect, { ...BASE, ...more, value: undefined });
    await open();
    row('Docs').focus();
    if (leavesOnly) row('Docs').click();
    else
      row('Docs').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await flush(60);
    expect(onExpand.mock.calls).toEqual([[['docs'], 'docs']]);
    expect(one('[role="status"]').textContent.trim()).toBe('Docs: No answer.');
    row('No answer.').querySelector('button')?.click();
    expect(onRetryItem.mock.calls).toEqual([['docs']]);
    expect(onChange).not.toHaveBeenCalled();
  });
});

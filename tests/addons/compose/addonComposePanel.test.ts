/** The Compose panel in the catalog UI (happy-dom): the lists, the steps, and what it tells the canvas. */
import { expect, test } from 'bun:test';

import {
  at,
  button,
  canvasDrew,
  drafts,
  E,
  emit,
  field,
  ID,
  lastDraft,
  layers,
  open,
  PARTS,
  panel,
  panelIds,
  section,
  settle,
  setupPanel,
  status,
  tellShown,
  type,
} from '../../support/composePanel';
import { flush, waitFor } from '../../support/dom';
import { layOut, point } from '../../support/dragPage';
import { range } from '../../support/range';

setupPanel();

test('the panel is there for screens only', () => {
  expect(panelIds('pages-home--screen')).toContain(ID);
  expect(panelIds('parts-tag--new')).not.toContain(ID);
});

test('it asks the canvas what is drawn, and the dev server whether it can save', () => {
  expect(panel().textContent).toContain('Drawing the screen…');
  expect(panel().querySelector('section')?.parentElement?.hidden).toBe(true);
  // Asked once: the canvas tells by itself each time it has drawn
  expect(at.sent).toEqual([[E('hello')], [E('ask')], [E('hello')]]);
  canvasDrew();
  expect(layers()).toEqual(['*Column', 'Heading “Hi”', 'Card: Plain', 'Tag: New']);
  expect(section('Code').textContent).toBe('Code<Code />');
  // Nothing differs from the file, and the panel is not shown yet: the canvas is left alone
  expect(drafts()).toEqual([]);
});

test('the canvas is edited while the panel is shown', () => {
  open();
  tellShown(true);
  expect(lastDraft()).toMatchObject({ key: at.key, selected: 'root', editing: true });
  tellShown(true);
  expect(drafts()).toHaveLength(1);
  settle();
  expect(drafts()).toHaveLength(1);
  // A canvas that was loaded again knows nothing any more
  canvasDrew();
  expect(drafts()).toHaveLength(2);
  tellShown(false);
  expect(lastDraft().editing).toBe(false);
});

test('a part of the list is added where the selection is; the search narrows the list', () => {
  open();
  const parts = section('Parts');
  expect([...parts.querySelectorAll('button')].map((b) => b.textContent)).toEqual([
    'Column',
    'Row',
    'Grid',
    'Heading',
    'Text',
    'Plain',
    'New',
    'Sale',
  ]);
  type(parts.querySelector('input') ?? field('none'), 'tag sa');
  expect([...parts.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Sale']);
  type(parts.querySelector('input') ?? field('none'), 'zzz');
  expect(parts.textContent).toContain('No component has this name.');
  type(parts.querySelector('input') ?? field('none'), '');
  button('Add Row').click();
  expect(layers()).toEqual(['Column', 'Heading “Hi”', 'Card: Plain', 'Tag: New', '*Row']);
  button('Add Sale').click();
  expect(layers().slice(-2)).toEqual(['Row', '*Tag: Sale']);
  const { root, selected } = lastDraft();
  expect(root.children.at(-1)?.children[0]).toMatchObject({
    id: selected,
    part: { story: 'tag--sale' },
  });
  expect(status()).toBe('Start the dev server to save screens.');
});

test('a part of the list can be dragged to the canvas', () => {
  open();
  const data = new Map<string, string>();
  const event = new DragEvent('dragstart', { bubbles: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { setData: (kind: string, text: string) => data.set(kind, text) },
  });
  button('Add Grid').dispatchEvent(event);
  expect([...data]).toEqual([['application/x-soroe-part', '{"part":{"layout":"grid"}}']]);
  expect(button('Add Grid').draggable).toBe(true);
});

test('a part of the screen moves in the list with the arrows, and keeps the focus', async () => {
  open();
  const list = section('On the screen');
  const press = (key: string): void => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(event);
  };
  button('Tag: New', list).focus();
  press('ArrowUp');
  await flush(20);
  expect(layers()).toEqual(['Column', 'Heading “Hi”', '*Tag: New', 'Card: Plain']);
  expect(document.activeElement?.textContent).toBe('Tag: New');
  expect(document.body.textContent).toContain('Tag: New, 2 of 3');
  press('End');
  expect(layers().at(-1)).toBe('*Tag: New');
  // The screen itself stays where it is, and only what holds parts takes some
  const marks = [...list.querySelectorAll('[data-drop-place]')].map((el) => el.textContent);
  expect(marks).toEqual(['Column', 'Card: Plain']);
  expect(list.querySelectorAll('[data-drag-handle]')).toHaveLength(3);
});

test('a part let go over one that holds parts goes into it', async () => {
  open();
  const list = section('On the screen');
  const undo = layOut();
  // One below the other, 20 high; the lists are where their parts are
  [...list.querySelectorAll<HTMLElement>('ul button')].forEach((el, i) => {
    el.dataset['at'] = `0,${i * 20},100,20`;
    if (i > 0 && el.parentElement !== null) el.parentElement.dataset['at'] = el.dataset['at'];
  });
  const inner = list.querySelector<HTMLElement>('[data-drag-list]');
  if (inner !== null) inner.dataset['at'] = '0,20,100,60';
  await point('down', [10, 70], {}, button('Tag: New', list));
  await point('move', [10, 50], {}, button('Card: Plain', list));
  await point('up', [10, 50], {}, button('Card: Plain', list));
  await waitFor(() => drafts().length > 0);
  undo();
  expect(lastDraft().root.children[1]?.children[0]?.part).toEqual({ story: 'tag--new' });
  expect(document.body.textContent).toContain('Tag: New, Card: Plain');
  button('Move out').click();
  expect(layers()).toEqual(['Column', 'Heading “Hi”', 'Card: Plain', '*Tag: New']);
});

test('the list stays when the canvas has drawn, for someone may be dragging in it', () => {
  open();
  const before = button('Tag: New', section('On the screen'));
  canvasDrew({ parts: Object.fromEntries(Object.entries(PARTS).toReversed()) });
  expect(button('Tag: New', section('On the screen'))).toBe(before);
  // A part that takes others from now on is another list
  canvasDrew({ parts: { ...PARTS, 'tag--new': { ...PARTS['tag--new'], holds: true } } });
  expect(button('Tag: New', section('On the screen')).dataset['dropPlace']).toBeDefined();
});

test('undo and redo, by the buttons and by the keys', () => {
  open();
  expect(button('Undo').getAttribute('aria-disabled')).toBe('true');
  button('Undo').click();
  button('Add Row').click();
  expect(button('Redo').getAttribute('aria-disabled')).toBe('true');
  button('Undo').click();
  expect(layers()).toEqual(['*Column', 'Heading “Hi”', 'Card: Plain', 'Tag: New']);
  button('Redo').click();
  expect(layers()).toHaveLength(5);
  const keys = (init: KeyboardEventInit, target: Element = panel()): void => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, ...init }),
    );
  };
  keys({});
  expect(layers()).toHaveLength(4);
  keys({ shiftKey: true, ctrlKey: false, metaKey: true, key: 'Z' });
  expect(layers()).toHaveLength(5);
  // In a field the keys undo the typing
  keys({}, section('Parts').querySelector('input') ?? panel());
  keys({ ctrlKey: false });
  expect(layers()).toHaveLength(5);
});

test('the buttons move and delete the selected part, and keep the focus', () => {
  open();
  const tree = section('On the screen');
  button('Tag: New', tree).click();
  expect(lastDraft().selected).toBe('root.2');
  expect(button('Move down').getAttribute('aria-disabled')).toBe('true');
  button('Move up').focus();
  button('Move up').click();
  expect(layers()).toEqual(['Column', 'Heading “Hi”', '*Tag: New', 'Card: Plain']);
  expect(document.activeElement?.textContent).toBe('Move up');
  button('Move down').click();
  button('Move into the one before').click();
  expect(lastDraft().root.children[1]?.children.map(({ id }) => id)).toEqual(['root.2']);
  button('Move out').click();
  expect(layers()).toEqual(['Column', 'Heading “Hi”', 'Card: Plain', '*Tag: New']);
  // The heading holds nothing
  button('Card: Plain', tree).click();
  expect(button('Move into the one before').getAttribute('aria-disabled')).toBe('true');
  button('Delete').click();
  expect(layers()).toEqual(['Column', 'Heading “Hi”', '*Tag: New']);
  const press = (pressed: string, name: string): void => {
    button(name, tree).dispatchEvent(new KeyboardEvent('keydown', { key: pressed, bubbles: true }));
  };
  press('Delete', 'Heading “Hi”'); // not the selected one
  press('a', 'Tag: New');
  expect(layers()).toHaveLength(3);
  button('Tag: New', tree).focus();
  press('Backspace', 'Tag: New');
  expect(layers()).toEqual(['Column', '*Heading “Hi”']);
  // The part that had the focus is gone: the selected one has it now
  expect(document.activeElement?.textContent).toBe('Heading “Hi”');
  button('Column', tree).click();
  expect(button('Delete').getAttribute('aria-disabled')).toBe('true');
  button('Delete').click();
  expect(layers()).toHaveLength(2);
  range(0, 6).forEach(() => {
    button('Undo').click();
  });
  expect(layers()).toEqual(['*Column', 'Heading “Hi”', 'Card: Plain', 'Tag: New']);
});

test('what the canvas tells: a click selects, a drop adds or moves', () => {
  open();
  emit('select', 'root.1');
  expect(layers()).toContain('*Card: Plain');
  emit('drop', { drag: { part: { story: 'tag--sale' } }, place: { parent: 'root.1', index: 0 } });
  expect(lastDraft().root.children[1]?.children[0]?.part).toEqual({ story: 'tag--sale' });
  emit('drop', { drag: { node: 'root.2' }, place: { parent: 'root', index: 0 } });
  expect(lastDraft().root.children.map(({ id }) => id)).toEqual(['root.2', 'root.0', 'root.1']);
});

test('what does not fit leaves the screen as it is', () => {
  open();
  const before = layers();
  const told = drafts().length;
  emit('select', 1);
  emit('drop', { drag: { node: 'root.2' }, place: { parent: 'root', index: -1 } });
  emit('drop', undefined);
  emit('saved', 'yes');
  emit('drawn', '{');
  emit('drawn', '{"key": "k"}');
  expect(layers()).toEqual(before);
  expect(drafts()).toHaveLength(told);
});

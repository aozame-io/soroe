/** The Elements panel in the manager: where it opens, what it sends, and what it shows (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../dom';
import {
  actions,
  editsTool,
  field,
  HTML_EDIT,
  inspectTool,
  key,
  manager,
  named,
  PANEL,
  panel,
  press,
  show,
  STYLE_EDIT,
  tell,
  titleNow,
} from './panelStage';

test('Inspect opens the panel on the right, and puts everything back after it', () => {
  manager.state.panelPosition = 'bottom';
  manager.open = false;
  manager.tab = 'controls';
  inspectTool().click();
  expect([manager.state.panelPosition, manager.open, manager.tab]).toEqual(['right', true, PANEL]);
  inspectTool().click();
  expect([manager.state.panelPosition, manager.open, manager.tab]).toEqual([
    'bottom',
    false,
    'controls',
  ]);

  // On another manager.tab by then: that one stays open
  inspectTool().click();
  manager.tab = 'a11y';
  inspectTool().click();
  expect([manager.open, manager.tab]).toEqual([true, 'a11y']);

  // Moved down by hand: down it stays
  manager.tab = 'controls';
  inspectTool().click();
  manager.state.panelPosition = 'bottom';
  inspectTool().click();
  inspectTool().click();
  expect(manager.state.panelPosition).toBe('bottom');
  inspectTool().click();
});

test('the canvas works for the panel only while that is shown', async () => {
  manager.open = true;
  manager.tab = PANEL;
  editsTool();
  manager.sent = [];
  manager.tab = 'controls';
  editsTool();
  manager.tab = PANEL;
  editsTool();
  editsTool();
  expect(manager.sent).toEqual([
    ['watch', false],
    ['watch', true],
  ]);
  // A canvas that was loaded anew does not know
  await show({ watched: false });
  expect(manager.sent).toHaveLength(3);
});

test('without an element it says how to choose one', async () => {
  await show({ selected: undefined, pinned: false });
  expect(panel().textContent).toContain('Point at an element in the story');
  await press('Point at an element');
  expect(manager.globals['inspect']).toBe(true);
  expect(actions()).toEqual([{ type: 'release' }]);
  await show({ pinned: false });
  expect(panel().textContent).toContain('Click to keep this element');
  manager.globals = {};
});

test('the lines of the HTML choose, open, mark and edit', async () => {
  const lines = [...panel().querySelectorAll<HTMLElement>('[data-node]')];
  expect(lines.map((el) => el.textContent)).toEqual([
    '<div class="a" hidden>',
    'words',
    '<b>x</b>',
    '<ul>…</ul>',
  ]);
  lines[2]?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  lines[2]?.closest('[role="tree"]')?.parentElement?.dispatchEvent(new MouseEvent('mouseleave'));
  expect(manager.sent).toEqual([
    ['act', { type: 'point', node: 'n3' }],
    ['act', { type: 'point' }],
  ]);
  lines[2]?.click();
  expect(actions()).toContainEqual({ type: 'select', node: 'n3' });
  lines[2]?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  expect(actions()).toEqual([
    { type: 'select', node: 'n3' },
    { type: 'readHtml', node: 'n3' },
  ]);
  const top = panel().querySelector('[role="treeitem"]');
  if (top === null) throw new Error('no line');
  await key(top, 'ArrowLeft');
  expect(actions()).toContainEqual({ type: 'expand', node: 'n1', open: false });
});

test('styles from around the element are one press away', async () => {
  expect(() => named('cursor')).toThrow();
  await press('Inherited styles');
  expect(field('cursor').value).toBe('default');
  expect(panel().textContent).toContain('Inherited from body');
});

test('the HTML is written in a box', async () => {
  const box = (): HTMLTextAreaElement => {
    const el = named('HTML');
    if (!(el instanceof HTMLTextAreaElement)) throw new Error('no box');
    return el;
  };
  const write = async (text: string): Promise<void> => {
    const area = box();
    area.value = text;
    area.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await flush();
  };
  await press('Edit the HTML of div.a');
  expect(actions()).toEqual([{ type: 'readHtml', node: 'n1' }]);
  await tell('soroe/devtools/html', 'n1', '<div></div>');
  expect(box().value).toBe('<div></div>');
  await write('<p></p>');
  await key(box(), 'Enter');
  await key(box(), 'Enter', { ctrlKey: true });
  await tell('soroe/devtools/html', 'n1', '<div></div>');
  await write('<i></i>');
  await press('Apply');
  expect(actions()).toEqual([
    { type: 'writeHtml', node: 'n1', html: '<p></p>' },
    { type: 'writeHtml', node: 'n1', html: '<i></i>' },
  ]);
  await tell('soroe/devtools/html', 'n1', '<div></div>');
  await key(box(), 'Escape');
  expect(() => named('HTML')).toThrow();
  await tell('soroe/devtools/html', 'n1', '<div></div>');
  await press('Point at another element');
  expect(() => named('HTML')).toThrow();
  manager.globals = {};
  // Another story
  await tell('soroe/devtools/html', 'n1', '<div></div>');
  await tell('storyChanged');
  expect(() => named('HTML')).toThrow();
});

test('says that something is changed, and shows what', async () => {
  expect(titleNow()).toBe('Elements');
  expect(editsTool()).toBeNull();
  const before = manager.refreshed;
  await show({ edits: [STYLE_EDIT] });
  expect(manager.refreshed).toBe(before + 1);
  expect(panel().textContent).toContain('1 change');
  await show({ edits: [STYLE_EDIT, HTML_EDIT] });
  expect(titleNow()).toBe('Elements (2)');
  expect(panel().textContent).toContain('2 changes');
  const sign = editsTool();
  if (!(sign instanceof HTMLElement)) throw new Error('no sign');
  expect(sign.textContent).toContain('Editing 2');
  manager.open = false;
  sign.click();
  await flush();
  expect(manager.open).toBe(true);
  expect([...panel().querySelectorAll('pre')].map((el) => el.textContent)).toEqual([
    '  .a {-   color: blue;+   color: red;  }',
    '- <b>y</b>+ <b>x</b>',
  ]);
  let copied = '';
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: async (text: string) => {
        copied = text;
      },
    },
    configurable: true,
  });
  await press('Copy the changes');
  expect(copied).toContain('+   color: red;');
  manager.sent = [];
  await press('Undo the change of HTML');
  await press('Clear');
  expect(actions()).toEqual([{ type: 'undo', edit: 'edit-2' }, { type: 'clear' }]);
  await press('Back to the element');
  expect(field('padding').value).toBe('8px 16px');
  await show({ edits: [] });
  expect(editsTool()).toBeNull();
});

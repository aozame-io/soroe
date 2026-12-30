/** The Elements panel in the manager: where it opens, what it sends, and what it shows (happy-dom). */
import { expect, test } from 'bun:test';

import { flush } from '../../../support/dom';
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

test.each(['bottom', 'right'] as const)(
  'Inspect opens the panel at the %s, where the reader has it, and puts everything back after it',
  (position) => {
    manager.state.panelPosition = position;
    manager.open = false;
    manager.tab = 'controls';
    const now = () => [manager.state.panelPosition, manager.open, manager.tab];
    inspectTool().click();
    expect(now()).toEqual([position, true, PANEL]);
    inspectTool().click();
    expect(now()).toEqual([position, false, 'controls']);

    // On another tab by then: that one stays open
    inspectTool().click();
    manager.tab = 'a11y';
    inspectTool().click();
    expect(now()).toEqual([position, true, 'a11y']);

    // Closed by hand: it does not come up again
    manager.tab = 'controls';
    inspectTool().click();
    manager.open = false;
    inspectTool().click();
    expect(now()).toEqual([position, false, 'controls']);
  },
);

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
  manager.open = true;
  manager.tab = PANEL;
  await show({ selected: undefined, pinned: false });
  expect(panel().textContent).toContain('Point at an element in the story');
  await press('Point at an element');
  expect(manager.globals['inspect']).toBe(true);
  expect(actions()).toEqual([{ type: 'release' }]);
  await show({ pinned: false });
  expect(panel().textContent).toContain('Click to keep this element');
  // The button in the panel leaves the panel open, and lets go of a chosen element
  expect(named('Inspect').getAttribute('aria-pressed')).toBe('true');
  await press('Inspect');
  expect(manager.globals['inspect']).toBe(false);
  expect([manager.open, manager.tab]).toEqual([true, PANEL]);
  manager.globals = {};
});

test('the lines of the HTML choose, open, mark and edit', async () => {
  const lines = [...panel().querySelectorAll<HTMLElement>('[data-node]')];
  expect(lines.map((el) => el.textContent)).toEqual([
    '<div class="a" hidden +>',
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
  expect(actions()).toEqual([{ type: 'readHtml', node: 'n3' }]);
  const top = panel().querySelector('[role="treeitem"]');
  if (top === null) throw new Error('no line');
  await key(top, 'ArrowLeft');
  expect(actions()).toContainEqual({ type: 'expand', node: 'n1', open: false });
});

test('styles from around the element are always there, under the name of where they are from', () => {
  expect(field('cursor').value).toBe('default');
  expect(panel().textContent).toContain('Inherited from body');
  expect(() => named('Inherited styles')).toThrow();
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
  // The toolbar is short of room: the words are in the title only
  expect(sign.textContent).toBe('');
  expect(sign.title).toContain('2 changes');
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
  // One is left: still the changes
  await show({ edits: [STYLE_EDIT] });
  expect(panel().querySelectorAll('pre')).toHaveLength(1);
  await press('Clear');
  expect(actions()).toEqual([{ type: 'undo', edit: 'edit-2' }, { type: 'clear' }]);
  await press('Back to the element');
  expect(field('padding').value).toBe('8px 16px');
  await show({ edits: [] });
  expect(editsTool()).toBeNull();
});

test('counts what was changed in Controls too, and puts it back', async () => {
  manager.args = { label: 'Buy', onClick: { __fn: 'onClick' }, tags: ['a'] };
  const before = manager.refreshed;
  await tell('storyArgsUpdated');
  // The tab and the toolbar have another number to show
  expect(manager.refreshed).toBe(before + 1);
  expect(titleNow()).toBe('Elements (2)');
  await show({ edits: [STYLE_EDIT] });
  expect(titleNow()).toBe('Elements (3)');
  const sign = editsTool();
  if (!(sign instanceof HTMLElement)) throw new Error('no sign');
  sign.click();
  await flush();
  expect(panel().querySelector('pre')?.textContent).toBe(
    '- label: "Save"+ label: "Buy"+ tags: [+   "a"+ ]',
  );
  manager.sent = [];
  await press('Undo the change of label');
  expect(manager.reset).toEqual([['label']]);
  expect(actions()).toEqual([]);
  await press('Clear');
  expect(manager.reset).toEqual([['label'], 'all']);
  expect(actions()).toEqual([{ type: 'clear' }]);
  manager.args = manager.initialArgs;
  await show({ edits: [] });
  expect(editsTool()).toBeNull();
  expect(field('padding').value).toBe('8px 16px');
});

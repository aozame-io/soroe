/** A component of the design system draws the same element as the DOM function that addons get. */
import { expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from './dom';

setupDom();

/** An element with its attributes in one order, since that is no difference. */
const shape = (el: Element): unknown => ({
  tag: el.localName,
  attributes: Object.fromEntries(
    [...el.attributes]
      .map((a): [string, string] => [a.name, a.value])
      .toSorted(([a], [b]) => (a < b ? -1 : 1)),
  ),
  children: [...el.childNodes].map((c) => (c instanceof Element ? shape(c) : c.textContent)),
});

test('the parts without an icon', async () => {
  const { jsx, render } = await import('#preact');
  const dom = await import('#ui');
  const ui = await import('#ui/jsx');
  const drawn = (view: ComponentChildren): unknown => {
    const box = document.createElement('div');
    render(view, box);
    return [...box.children].map(shape);
  };
  const children = 'text';
  const url = 'https://example.com/';
  const nothing = (): void => undefined;
  const toggle = { title: 'Toolbar', checked: false, keys: 'T', onClick: nothing };
  const tabs = {
    label: 'Pages',
    items: [
      { id: 'a', title: 'A' },
      { id: 'b', title: 'B' },
    ],
    selected: 'b',
    onSelect: nothing,
  };
  const choice = {
    type: 'radio',
    name: 'n',
    value: 'v',
    checked: false,
    onChange: nothing,
  } as const;
  const pairs: [ComponentChildren, Element][] = [
    [jsx(ui.Badge, { tone: 'danger', children }), dom.badge(children, 'danger')],
    [jsx(ui.Dot, { tone: 'success' }), dom.dot('success')],
    [jsx(ui.Button, { children }), dom.button({}, children)],
    [jsx(ui.ButtonLink, { href: url, children }), dom.buttonLink({ href: url }, children)],
    [jsx(ui.Empty, { children }), dom.empty(children)],
    [jsx(ui.Muted, { children }), dom.muted(children)],
    [jsx(ui.ErrorBox, { alert: true, children }), dom.errorBox(children, { alert: true })],
    [jsx(ui.Kbd, { children }), dom.kbd(children)],
    [jsx(ui.MenuAnchor, { children }), dom.menuAnchor({}, children)],
    [jsx(ui.MenuSeparator, {}), dom.menuSeparator()],
    [jsx(ui.MenuItem, toggle), dom.menuItem(toggle)],
    [jsx(ui.Tabs, { ...tabs }), dom.tabs(tabs)],
    [jsx(ui.Choice, { ...choice, children }), dom.choice({ ...choice, label: children })],
    [
      jsx(ui.Choices, { role: 'group', label: 'Which', children }),
      dom.choices({ role: 'group', label: 'Which' }, children),
    ],
    [jsx(ui.PanelHead, { children }), dom.panelHead(children)],
    [jsx(ui.Log, { children }), dom.log(children)],
    [jsx(ui.LogName, { children }), dom.logName(children)],
    [jsx(ui.LogText, { children }), dom.logText(children)],
    [jsx(ui.ToolSeparator, {}), dom.toolSeparator()],
  ];
  for (const [view, el] of pairs) expect(drawn(view)).toEqual([shape(el)]);
});

test('an icon button has the same name, tooltip and class', async () => {
  const { jsx, render } = await import('#preact');
  const { iconButton } = await import('#ui');
  const { IconButton } = await import('#ui/jsx');
  const box = document.createElement('div');
  render(jsx(IconButton, { icon: 'reset', label: 'Reset' }), box);
  const attributes = (el: Element | null): string[] =>
    [...(el?.attributes ?? [])].map((a) => `${a.name}=${a.value}`).toSorted();
  expect(attributes(box.firstElementChild)).toEqual(attributes(iconButton('reset', 'Reset')));
  expect(box.querySelector('svg')).not.toBeNull();
});

test('a disabled menu of a bar does not open', async () => {
  const { jsx, render } = await import('#preact');
  const { ToolMenu } = await import('#ui/jsx');
  const box = document.createElement('div');
  const menu = { icon: 'grid', label: 'States', items: [], onToggle: () => undefined } as const;
  const opens = (disabled: boolean): boolean => {
    render(jsx(ToolMenu, { ...menu, disabled }), box);
    const summary = box.querySelector('summary');
    return summary?.dispatchEvent(new Event('click', { cancelable: true })) ?? false;
  };
  expect(opens(true)).toBe(false);
  expect(opens(false)).toBe(true);
});

test('a dialog holds the same, and is gone when it is closed', async () => {
  const { jsx, render } = await import('#preact');
  const dom = await import('#ui');
  const ui = await import('#ui/jsx');
  const about = { id: 'd', title: 'Title', description: 'What for', wide: true };
  const el = dom.dialog(about, dom.dialogActions(dom.button({}, 'OK')));
  const box = document.createElement('div');
  const actions = jsx(ui.DialogActions, { children: jsx(ui.Button, { children: 'OK' }) });
  render(jsx(ui.Dialog, { ...about, children: actions }), box);
  const drawn = box.querySelector('dialog');
  // The titles have an id in one of the two only: the JSX one is named by its heading
  drawn?.querySelector('h2')?.removeAttribute('id');
  expect(drawn?.className).toBe(el.className);
  expect([...(drawn?.children ?? [])].map(shape)).toEqual([...el.children].map(shape));
  dom.openDialog(el);
  expect(el.isConnected).toBe(true);
  el.close();
  expect(el.isConnected).toBe(false);
});

test('a tab says which one was chosen', async () => {
  const { tabs } = await import('#ui');
  const chosen: string[] = [];
  const items = [{ id: 'a', title: 'A' }];
  const row = tabs({
    label: 'Pages',
    items,
    selected: undefined,
    onSelect: (id) => {
      chosen.push(id);
    },
  });
  row.querySelector('button')?.click();
  expect(chosen).toEqual(['a']);
});

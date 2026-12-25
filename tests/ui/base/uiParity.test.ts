/** A component of the design system draws the same element as the DOM function that addons get. */
import { expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from '../../dom';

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
  const choice = {
    type: 'radio',
    name: 'n',
    value: 'v',
    checked: false,
    onChange: () => undefined,
  } as const;
  const pairs: [ComponentChildren, Element][] = [
    [jsx(ui.Badge, { tone: 'danger', children }), dom.badge(children, 'danger')],
    [jsx(ui.Dot, { tone: 'success' }), dom.dot('success')],
    [jsx(ui.Button, { children }), dom.button({}, children)],
    [jsx(ui.Empty, { children }), dom.empty(children)],
    [jsx(ui.Muted, { children }), dom.muted(children)],
    [jsx(ui.ErrorBox, { alert: true, children }), dom.errorBox(children, { alert: true })],
    [jsx(ui.MenuAnchor, { children }), dom.menuAnchor({}, children)],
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
  pairs.forEach(([view, el]) => {
    expect(drawn(view)).toEqual([shape(el)]);
  });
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

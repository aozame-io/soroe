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

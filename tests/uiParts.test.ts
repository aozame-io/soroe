/** What the JSX components of a small app say to a screen reader: names, roles and states. */
import { expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from './dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../packages/ui/jsx/index');

function draw(view: ComponentChildren): Element {
  const box = document.createElement('div');
  render(view, box);
  const [el] = box.children;
  if (el === undefined) throw new Error('nothing was drawn');
  return el;
}
const attributes = (el: Element | null, ...names: string[]): (string | null)[] =>
  names.map((name) => el?.getAttribute(name) ?? null);

test('a field that is wrong says so, and one that is right says nothing', () => {
  for (const part of [ui.TextField, ui.TextArea, ui.Select]) {
    expect(attributes(draw(jsx(part, { invalid: true })), 'aria-invalid')).toEqual(['true']);
    expect(attributes(draw(jsx(part, {})), 'aria-invalid')).toEqual([null]);
  }
});

test('a form field ties the control to its label, hint and error', () => {
  const field = (more: { error?: string; hint?: string; required?: string }): Element =>
    draw(
      jsx(ui.FormField, {
        id: 'x',
        label: 'Name',
        children: (control) => jsx(ui.TextField, control),
        ...more,
      }),
    );
  const names = ['id', 'aria-describedby', 'aria-invalid', 'required'];
  expect(attributes(field({}).querySelector('input'), ...names)).toEqual(['x', null, null, null]);
  const wrong = field({ hint: 'Short', error: 'Empty', required: 'Required' });
  expect(attributes(wrong.querySelector('input'), ...names)).toEqual([
    'x',
    'x-hint x-error',
    'true',
    '',
  ]);
  expect(wrong.querySelector('label')?.textContent).toBe('NameRequired');
  expect(wrong.querySelector('#x-hint')?.textContent).toBe('Short');
  expect(wrong.querySelector('#x-error')?.textContent).toBe('Empty');
  // There before the error is, or it would not be read
  expect(attributes(field({}).querySelector('#x-error'), 'aria-live')).toEqual(['polite']);
});

test('the provider adds nothing where a bundler brings the styles', () => {
  const box = document.createElement('div');
  render(jsx(ui.UiProvider, { nonce: 'x', children: 'App' }), box);
  expect(box.innerHTML).toBe('App');
});

test('headings have the level they are given', () => {
  const tags = ([1, 2, 3] as const).map(
    (level) => draw(jsx(ui.Heading, { level, children: 'T' })).localName,
  );
  expect(tags).toEqual(['h1', 'h2', 'h3']);
});

test('a notice interrupts only when it is an alert, and an area reads what appears in it', () => {
  const notice = (alert: boolean): Element => draw(jsx(ui.Notice, { alert, children: 'Saved' }));
  expect([notice(false), notice(true)].map((el) => el.getAttribute('role'))).toEqual([
    null,
    'alert',
  ]);
  expect(attributes(draw(jsx(ui.NoticeArea, {})), 'role')).toEqual(['status']);
});

test('progress and a spinner have a name, unless the text beside it says it', () => {
  const progress = draw(jsx(ui.Progress, { label: 'Tests', value: 1, max: 4 }));
  expect(attributes(progress, 'aria-label', 'value', 'max')).toEqual(['Tests', '1', '4']);
  const spinner = (label?: string): (string | null)[] =>
    attributes(
      draw(jsx(ui.Spinner, label === undefined ? {} : { label })),
      'role',
      'aria-label',
      'aria-hidden',
    );
  expect(spinner('Loading')).toEqual(['img', 'Loading', null]);
  expect(spinner()).toEqual([null, null, 'true']);
});

test('tabs and their view name each other, and Tab always finds one', () => {
  const items = [
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B' },
  ];
  const tabs = (selected: string | undefined): Element[] => [
    ...draw(
      jsx(ui.Tabs<string>, { id: 't', label: 'Views', items, selected, onSelect: () => undefined }),
    ).children,
  ];
  const stops = (selected?: string): (string | null)[] =>
    tabs(selected).map((el) => el.getAttribute('tabindex'));
  expect([stops('b'), stops()]).toEqual([
    ['-1', '0'],
    ['0', '-1'],
  ]);
  const panel = draw(jsx(ui.TabPanel, { tabs: 't', selected: 'b', children: 'B' }));
  expect(attributes(panel, 'aria-labelledby')).toEqual([tabs('b')[1]?.id ?? '']);
  expect(attributes(tabs('b')[1] ?? null, 'aria-controls')).toEqual([panel.id]);
});

test('a dialog is named by its heading and described by its text', () => {
  const dialog = draw(jsx(ui.Dialog, { id: 'd', title: 'Delete it?', description: 'For good.' }));
  const said = attributes(dialog, 'aria-labelledby', 'aria-describedby').map(
    (id) => dialog.querySelector(`#${id ?? ''}`)?.textContent,
  );
  expect(said).toEqual(['Delete it?', 'For good.']);
});

test('a link and a disclosure are those of the browser', () => {
  const link = draw(jsx(ui.Link, { href: '/a', children: 'A' }));
  expect([link.localName, link.getAttribute('href')]).toEqual(['a', '/a']);
  const more = draw(jsx(ui.Disclosure, { title: 'More', children: 'Text', open: true }));
  expect([more.localName, more.hasAttribute('open')]).toEqual(['details', true]);
  expect(more.querySelector('summary')?.textContent).toBe('More');
});

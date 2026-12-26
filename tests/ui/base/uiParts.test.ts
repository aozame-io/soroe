/** What the JSX components of a small app say to a screen reader: names, roles and states. */
import { expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/soroe');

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
  [ui.TextField, ui.TextArea, ui.Select].forEach((part) => {
    expect(attributes(draw(jsx(part, { invalid: true })), 'aria-invalid')).toEqual(['true']);
    expect(attributes(draw(jsx(part, {})), 'aria-invalid')).toEqual([null]);
  });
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

test('where there is nothing, an icon, a title and what to do next are around the words', () => {
  const box = draw(
    jsx(ui.Empty, {
      icon: 'search',
      title: 'No results',
      actions: 'Clear',
      children: 'Try another word.',
    }),
  );
  expect(box.querySelectorAll('svg')).toHaveLength(1);
  expect(box.querySelector('strong')?.textContent).toBe('No results');
  expect(box.textContent).toBe('No resultsTry another word.Clear');
});

test('another accent is on the element itself, one for both themes or one for each', () => {
  const accentOf = (accent: string | { light: string; dark: string }): string | undefined => {
    const button = draw(jsx(ui.Button, { accent, children: 'Save' }));
    expect(button.classList.contains('has-accent')).toBe(true);
    return button instanceof HTMLElement
      ? button.style.getPropertyValue('--soroe-accent')
      : undefined;
  };
  expect(accentOf('#0f7b4d')).toBe('#0f7b4d');
  expect(accentOf({ light: '#0f7b4d', dark: '#7fe0b0' })).toBe('light-dark(#0f7b4d, #7fe0b0)');
});

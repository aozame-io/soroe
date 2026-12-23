/** The tools of a bar: buttons, a list of checkboxes, and a choice of one value. */
import { afterEach, expect, test } from 'bun:test';

import type { ToolSelectProps } from '../../packages/ui/jsx/index';
import { setupDom } from '../dom';
import { all, clear, draw, one } from '../stage';

setupDom();
const ui = await import('../../packages/ui/jsx/index');
const dom = await import('#ui');

afterEach(clear);

const has = (...names: string[]): (string | null)[] =>
  names.map((name) => one('button, summary').getAttribute(name));
const nothing = (): void => undefined;

test('a tool is highlighted while what it opens is on, and pressed when it is a toggle', () => {
  draw(ui.Tool, { children: 'T' });
  expect(has('class', 'type')).toEqual(['soroe-tool', 'button']);
  draw(ui.Tool, { active: true, children: 'T' });
  expect(has('class')).toEqual(['soroe-tool is-active']);
  const button = { icon: 'grid', label: 'Grid', onClick: nothing } as const;
  draw(ui.ToolButton, button);
  expect(has('aria-label', 'title', 'aria-pressed', 'disabled')).toEqual([
    'Grid',
    'Grid',
    null,
    null,
  ]);
  expect(all('svg.is-l')).toHaveLength(1);
  draw(ui.ToolButton, { ...button, pressed: false, disabled: true });
  expect(has('aria-pressed', 'disabled')).toEqual(['false', '']);
});

test('a list of checkboxes is a named group, highlighted while one is on', () => {
  const menu = (checked: boolean, disabled?: boolean): void => {
    draw(ui.ToolMenu, {
      icon: 'grid' as const,
      label: 'States',
      items: [
        { id: 'hover', title: 'Hover', checked: false },
        { id: 'focus', title: 'Focus', checked },
      ],
      onToggle: nothing,
      ...(disabled === undefined ? {} : { disabled }),
    });
  };
  menu(false);
  expect(has('class', 'aria-disabled', 'aria-label')).toEqual(['soroe-tool', null, 'States']);
  expect(all('[role="group"][aria-label="States"] input')).toHaveLength(2);
  expect(all('summary svg.is-l')).toHaveLength(1);
  menu(true, true);
  expect(has('class', 'aria-disabled')).toEqual(['soroe-tool is-active', 'true']);
});

const ITEMS = [
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
];
const select = (more: Partial<ToolSelectProps> = {}): void => {
  draw(ui.ToolSelect, {
    label: 'Theme',
    items: ITEMS,
    value: undefined,
    onChange: nothing,
    ...more,
  });
};
const isOpen = (): boolean => document.querySelector('[role="listbox"]') !== null;

test('a choice says its label and value, and is highlighted when it can be reset', () => {
  const said = (): unknown[] => [
    one('button').textContent,
    ...has('aria-label', 'title', 'class', 'disabled'),
  ];
  select();
  expect(said()).toEqual(['Theme', 'Theme', 'Theme', 'soroe-select', null]);
  expect(has('aria-haspopup', 'aria-expanded')).toEqual(['listbox', 'false']);
  expect(all('button svg.is-s')).toHaveLength(1);
  select({ value: 'dark' });
  expect(said()).toEqual(['Dark', 'Theme: Dark', 'Theme: Dark', 'soroe-select', null]);
  const items = [{ value: '', title: 'Reset' }, ...ITEMS];
  select({ value: 'dark', items, labelled: true, title: 'Pick one', disabled: true });
  expect(said()).toEqual(['Theme: Dark', 'Theme: Dark', 'Pick one', 'soroe-select is-active', '']);
  select({ value: '', items });
  expect(said()).toEqual(['Theme', 'Theme', 'Theme', 'soroe-select', null]);
});

/** The choice as a component, and as the element that addons get. */
const CHOICES: [string, () => HTMLElement][] = [
  [
    'JSX',
    () => {
      select();
      return one('button');
    },
  ],
  [
    'DOM',
    () => {
      const button = dom.toolSelect({
        label: 'Theme',
        items: ITEMS,
        value: undefined,
        onChange: nothing,
      });
      document.body.append(button);
      return button;
    },
  ],
];

test.each(CHOICES)(
  '%s: only the up and down arrows open the list, and the page does not get them',
  (_name, make) => {
    const button = make();
    let reached = 0;
    const count = (): void => {
      reached += 1;
    };
    document.addEventListener('keydown', count);
    /** Whether the list is open after the key, and whether the browser may still use the key. */
    const press = (key: string, altKey = false): boolean[] => {
      const event = new KeyboardEvent('keydown', { key, altKey, bubbles: true, cancelable: true });
      const free = button.dispatchEvent(event);
      const open = isOpen();
      if (open) button.click(); // closes it again
      return [open, free];
    };
    expect(press('ArrowDown')).toEqual([true, false]);
    expect(press('ArrowUp')).toEqual([true, false]);
    expect(reached).toBe(0);
    expect(press('ArrowDown', true)).toEqual([false, true]);
    expect(press('Enter')).toEqual([false, true]); // the browser clicks
    expect(reached).toBe(2);
    expect(isOpen()).toBe(false);
    document.removeEventListener('keydown', count);
    button.remove();
  },
);

test('the tools that addons make without JSX say the same', () => {
  const read = (el: Element | null, ...names: string[]): (string | null)[] =>
    names.map((name) => el?.getAttribute(name) ?? null);
  const grid = dom.toolButton('grid', 'Grid', nothing);
  expect(read(grid, 'aria-pressed', 'title', 'disabled')).toEqual(['false', 'Grid', null]);
  expect(
    read(dom.toolButton('grid', 'Grid', nothing, true, true), 'aria-pressed', 'disabled'),
  ).toEqual(['true', '']);
  const summary = (checked: boolean, more: { disabled?: boolean } = {}): HTMLElement | null =>
    dom
      .toolMenu({
        icon: 'grid',
        label: 'States',
        items: [{ id: 'hover', title: 'Hover', checked }],
        onToggle: nothing,
        ...more,
      })
      .querySelector('summary');
  /** Whether the browser opens the menu. */
  const opens = (el: HTMLElement | null): boolean =>
    el?.dispatchEvent(new Event('click', { cancelable: true })) ?? false;
  const off = summary(false);
  expect(read(off, 'class', 'aria-disabled')).toEqual(['soroe-tool', null]);
  expect(opens(off)).toBe(true);
  const locked = summary(true, { disabled: true });
  expect(read(locked, 'class', 'aria-disabled')).toEqual(['soroe-tool is-active', 'true']);
  expect(opens(locked)).toBe(false);
  const icon = dom.icon('grid');
  expect([icon.namespaceURI, ...read(icon, 'class', 'aria-hidden', 'viewBox')]).toEqual([
    'http://www.w3.org/2000/svg',
    'soroe-icon is-m',
    'true',
    '0 0 16 16',
  ]);
  // The grid has a drawing of its own for a solid theme, the search icon has none: one more set of
  // paths, seen only there
  const inSolid = 'var(--soroe-icon-solid, 0)';
  const seen = (svg: SVGSVGElement): (string | null)[] =>
    [...svg.querySelectorAll('path')].map((path) => path.getAttribute('opacity'));
  expect(new Set(seen(icon))).toEqual(new Set([`calc(1 - ${inSolid})`, inSolid]));
  expect(new Set(seen(dom.icon('check')))).toEqual(new Set([null]));
  expect(icon.getAttribute('stroke-width')).toBe(
    `calc(var(--soroe-icon-stroke, 1.3) + 0.3 * ${inSolid})`,
  );
  // An addon's own drawing goes the same way
  const own = dom.icon(dom.drawing('M2 2H6V6H2ZM8 8l4 4', 'M2 2H8V8H2Z'));
  expect(own.innerHTML).toBe(
    `<path d="M2 2H6V6H2Z" fill="currentColor" fill-opacity="max(var(--soroe-icon-tone, 0), ${inSolid})" fill-rule="evenodd" opacity="calc(1 - ${inSolid})"></path><path d="M8 8l4 4" opacity="calc(1 - ${inSolid})"></path><path d="M2 2H8V8H2Z" fill="currentColor" fill-opacity="1" fill-rule="evenodd" opacity="${inSolid}"></path>`,
  );
});

test('Home and End go to the ends of the list, a letter to the next that starts with it', () => {
  const items = [...ITEMS, { value: 'dim', title: 'Dim' }];
  const press = (key: string): string => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    return document.activeElement?.textContent ?? '';
  };
  select({ items, value: 'dark' });
  one('button').click();
  expect(['End', 'Home', 'd', 'd', 'd', 'x', 'ArrowDown'].map(press)).toEqual([
    'Dim',
    'Light',
    'Dark',
    'Dim',
    'Dark',
    'Dark',
    'Dim',
  ]);
  press('Escape');
  expect(isOpen()).toBe(false);
});

/** The toolbar's button with a list of values: keyboard, focus, and the toolbar drawn again. */
import { afterEach, describe, expect, test } from 'bun:test';

import { openList, setupDom } from '../../dom';
import { key } from '../../managerBoot';

setupDom();

const { toolSelect } = await import('../../../packages/ui/src/toolSelect');

const picked: string[] = [];
const items = ['Light', 'Dark', 'Dim'].map((title) => ({ value: title.toLowerCase(), title }));
const make = (value?: string): HTMLElement => {
  const el = toolSelect({ label: 'Theme', items, value, onChange: (v) => void picked.push(v) });
  document.body.append(el);
  return el;
};
const list = (): HTMLElement | null => document.querySelector('[role="listbox"]');
const press = (k: string, init?: KeyboardEventInit): void => {
  key(k, init, document.activeElement ?? document.body);
};
const at = (): string | undefined =>
  document.activeElement instanceof HTMLElement
    ? document.activeElement.dataset['value']
    : undefined;

afterEach(() => {
  document.body.replaceChildren();
  picked.length = 0;
});

describe('toolSelect', () => {
  test('one button holds the icon and the value, and says what it is', () => {
    const el = make('dark');
    expect(el.tagName).toBe('BUTTON');
    expect(el.textContent).toBe('Dark');
    expect(el.getAttribute('aria-label')).toBe('Theme: Dark');
    expect(make().textContent).toBe('Theme');
  });

  test('with an icon alone, the value is in the name and the tooltip', () => {
    const icon = document.createElement('svg');
    const make1 = (value: string | undefined, disabled = false): HTMLElement =>
      toolSelect({
        label: 'Filter',
        title: 'Change the filter',
        prefix: icon,
        iconOnly: true,
        disabled,
        items: [{ value: '', title: 'Reset' }, ...items],
        value,
        onChange: () => undefined,
      });
    expect(make1(undefined).textContent).toBe('');
    expect(make1(undefined).title).toBe('Change the filter');
    expect('on' in make1(undefined).dataset).toBe(false);
    expect(make1('dark').title).toBe('Filter: Dark');
    expect(make1('dark').getAttribute('aria-label')).toBe('Filter: Dark');
    expect('on' in make1('dark').dataset).toBe(true);
    // Why it cannot be changed is worth more
    expect(make1('dark', true).title).toBe('Change the filter');
  });

  test('the keyboard opens the list, moves in it and chooses', () => {
    const el = make('dark');
    el.focus();
    press('ArrowDown');
    expect(el.getAttribute('aria-expanded')).toBe('true');
    expect(at()).toBe('dark');
    press('ArrowUp');
    expect(at()).toBe('light');
    press('ArrowUp');
    expect(at()).toBe('light');
    press('End');
    press('ArrowDown');
    expect(at()).toBe('dim');
    press('Home');
    press('d');
    expect(at()).toBe('dark');
    press('d');
    expect(at()).toBe('dim');
    press('x');
    press('F1');
    expect(at()).toBe('dim');
    press('Enter');
    expect(picked).toEqual(['dim']);
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(el);
  });

  test('Escape and Tab close it, and only the list hears them', () => {
    const heard: string[] = [];
    const listen = (e: KeyboardEvent): void => void heard.push(e.key);
    document.addEventListener('keydown', listen);
    const el = make('dark');
    ['Escape', 'Tab'].forEach((k) => {
      openList(el);
      press('ArrowRight', { altKey: true }); // a shortcut of the page
      press(k);
      expect(list()).toBeNull();
      expect(el.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(el);
    });
    document.removeEventListener('keydown', listen);
    expect(heard).toEqual(['ArrowRight', 'ArrowRight']);
    expect(picked).toEqual([]);
  });

  test('closes when the focus goes elsewhere, and on a second click', () => {
    const el = make('dark');
    const other = document.createElement('button');
    document.body.append(other);
    openList(el);
    other.focus();
    expect(list()).toBeNull();
    openList(el);
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    el.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true); // the list keeps the focus until the click
    el.click();
    expect(list()).toBeNull();
  });

  test('stays open when the toolbar is drawn again under it', () => {
    const el = make('dark');
    openList(el);
    el.remove();
    const next = make('dark');
    expect(next.getAttribute('aria-expanded')).toBe('true');
    press('Escape');
    expect(document.activeElement).toBe(next);
  });

  test('headings group the options, and typing a word finds one', () => {
    const el = toolSelect({
      label: 'Viewport',
      items: [
        { value: '', title: 'Reset' },
        { value: 'p9', title: 'Pixel 9', detail: '412×924', group: 'Android' },
        { value: 'g24', title: 'Galaxy S24', group: 'Android' },
        { value: 'g26', title: 'Galaxy S26', group: 'Android' },
        { value: 'ipad', title: 'iPad', group: 'Tablets' },
      ],
      value: undefined,
      onChange: (v) => void picked.push(v),
    });
    document.body.append(el);
    const options = openList(el);
    expect(options.map((o) => o.textContent)).toContain('Pixel 9 412×924');
    const groups = [...(list()?.querySelectorAll('[role="group"]') ?? [])];
    expect(groups.map((g) => g.getAttribute('aria-label'))).toEqual(['Android', 'Tablets']);
    expect(groups.map((g) => g.querySelectorAll('[role="option"]').length)).toEqual([3, 1]);
    'galaxy s26'.split('').forEach((c) => {
      press(c);
    });
    expect(at()).toBe('g26');
    press('Enter');
    expect(picked).toEqual(['g26']);
  });
});

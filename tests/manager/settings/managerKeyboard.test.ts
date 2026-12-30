/** The manager without a mouse: the tree's arrow keys, the panel's handle, menus, and what is said. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import type { ArgType } from '../../../src/shared/types';
import { controlFor } from '../../../src/ui/controls/controlInputs';
import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ dev: true, wsToken: 'secret' }));

const TEST = 'forms-button--primary:works';
const focused = (): HTMLElement => {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) throw new Error('nothing has the focus');
  return el;
};
/** The row that has the focus, by its text. */
const at = (): string | undefined =>
  focused().querySelector(':scope > .soroe-row .soroe-node-label')?.textContent;
const expanded = (el = focused()): string | null => el.getAttribute('aria-expanded');
const press = async (...keys: string[]): Promise<void> => {
  // oxlint-disable-next-line no-restricted-syntax -- one key after the other
  for (const k of keys) {
    key(k, {}, focused());
    // oxlint-disable-next-line eslint/no-await-in-loop -- one key after the other
    await flush();
  }
};
const stops = (): (string | null)[] =>
  $$('[role="treeitem"][tabindex="0"]').map((row) => row.getAttribute('aria-labelledby'));
const size = (el: HTMLElement, width: number, height: number): void => {
  el.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
};

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/card--basic',
    entries: [
      entry('Forms/Button', 'Primary', { id: 'forms-button--primary', tags: ['dev', 'test'] }),
      entry('Forms/Button', 'works', {
        id: TEST,
        subtype: 'test',
        parent: 'forms-button--primary',
      }),
      entry('Forms/Button', 'Secondary', { id: 'forms-button--secondary' }),
      entry('Card', 'Basic', { id: 'card--basic' }),
    ],
  });
});

describe('sidebar tree', () => {
  test('is one tab stop, on the selected story at first', () => {
    expect(stops()).toEqual(['soroe-row-card--basic']);
    key('1', { code: 'Digit1' });
    expect(at()).toBe('Basic');
  });

  test('↑ ↓ Home End go through the rows that are shown', async () => {
    await press('Home');
    expect(at()).toBe('Card');
    await press('ArrowUp');
    expect(at()).toBe('Card');
    await press('ArrowDown', 'ArrowDown');
    expect(at()).toBe('Forms');
    await press('ArrowDown', 'ArrowDown');
    expect(at()).toBe('Button');
    await press('ArrowUp', 'ArrowUp');
    expect(at()).toBe('Basic');
    await press('End');
    expect(at()).toBe('Button');
    expect(stops()).toHaveLength(1);
  });

  test('→ opens a branch, then goes into it; ← closes it, then goes to its parent', async () => {
    expect(expanded()).toBe('false');
    await press('ArrowRight');
    expect([at(), expanded()]).toEqual(['Button', 'true']);
    await press('ArrowRight');
    expect(at()).toBe('Primary');
    // The tests of a story open in the same way
    await press('ArrowRight', 'ArrowRight');
    expect(at()).toBe('works');
    await press('ArrowRight');
    expect(at()).toBe('works');
    await press('ArrowLeft', 'ArrowLeft');
    expect([at(), expanded()]).toEqual(['Primary', 'false']);
    await press('ArrowLeft', 'ArrowLeft');
    expect([at(), expanded()]).toEqual(['Button', 'false']);
  });

  test('Enter and Space do what a click does; shortcuts with a modifier stay shortcuts', async () => {
    await press('Enter', 'ArrowDown');
    expect(at()).toBe('Primary');
    await press(' ');
    expect(focused().getAttribute('aria-selected')).toBe('true');
    key('ArrowRight', { altKey: true }, focused());
    await flush();
    expect($('.soroe-leaf.is-selected').dataset['id']).not.toBe('forms-button--primary');
  });

  test('a row is named by its own text, and its buttons can be reached from it only', async () => {
    const button = $('[aria-labelledby="soroe-row-Forms%2FButton"]');
    button.focus();
    await flush();
    expect(document.querySelector('[id="soroe-row-Forms%2FButton"]')?.textContent).toBe('Button');
    const reachable = $$('.soroe-row-menu-button[tabindex="0"]');
    expect(reachable).toHaveLength(1);
    expect(button.contains(reachable[0] ?? null)).toBe(true);
  });

  test('the filter says how many components it left', async () => {
    const box = $('.soroe-search') as HTMLInputElement;
    const search = async (text: string): Promise<string> => {
      box.value = text;
      box.dispatchEvent(new Event('input'));
      await Bun.sleep(80);
      return $('.soroe-live').textContent;
    };
    expect(await search('button')).toBe('1 result');
    // What is left stays open: ← goes on to the parent
    $$('[role="treeitem"]').at(1)?.focus();
    await press('ArrowLeft');
    expect(at()).toBe('Forms');
    expect(await search('zzz')).toBe('No component has this name.');
    expect(await search('')).toBe('');
  });
});

describe('panel handle', () => {
  const panelSize = (name: string): string => $('.soroe-main').style.getPropertyValue(name);

  test('the arrow keys, Home and End resize the panel', () => {
    size($('.soroe-main'), 1000, 800);
    size($('.soroe-panel'), 400, 300);
    const handle = $('.soroe-resizer');
    handle.focus();
    expect([handle.ariaOrientation, handle.ariaValueNow, handle.ariaValueMax]).toEqual([
      'horizontal',
      '300',
      '680',
    ]);
    key('ArrowUp', {}, handle);
    expect(panelSize('--panel-h')).toBe('310px');
    key('ArrowDown', { shiftKey: true }, handle);
    expect(panelSize('--panel-h')).toBe('250px');
    key('End', {}, handle);
    expect(panelSize('--panel-h')).toBe('680px');
    key('Home', {}, handle);
    expect(panelSize('--panel-h')).toBe('80px');
    key('ArrowUp', { altKey: true }, handle);
    key('x', {}, handle);
    expect(panelSize('--panel-h')).toBe('80px');
    expect(localStorage.getItem('soroe:panelH')).toBe('"80px"');
  });

  test('the menu does the same without a drag', async () => {
    const pick = async (title: string): Promise<void> => {
      $('.soroe-sidebar [aria-haspopup="menu"]').click();
      await flush();
      $$('.soroe-sidebar-menu [role^="menuitem"]')
        .find((item) => item.textContent.startsWith(title))
        ?.click();
      await flush();
    };
    await pick('Large addons panel');
    expect(panelSize('--panel-h')).toBe('480px');
    size($('.soroe-panel'), 400, 480);
    await pick('Large addons panel');
    expect(panelSize('--panel-h')).toBe('');
    const width = (): string => $('#app').style.getPropertyValue('--sidebar-w');
    const before = width();
    await pick('Wide sidebar');
    expect(width()).not.toBe(before);
    await pick('Wide sidebar');
    expect(width()).toBe(before);
  });
});

describe('popups', () => {
  test('a menu takes the focus and gives it back', async () => {
    const button = $('.soroe-sidebar [aria-haspopup="menu"]');
    const isOpen = (): boolean => button.closest('details')?.open === true;
    button.click();
    await flush();
    expect(focused().textContent).toStartWith('About soroe');
    await press('End');
    expect(focused().textContent).toStartWith('Collapse all');
    await press('a');
    expect(focused().textContent).toStartWith('About soroe');
    await press('Escape');
    expect(document.activeElement).toBe(button);
    expect(isOpen()).toBe(false);
    button.click();
    await flush();
    await press('Tab');
    expect(document.activeElement).toBe(button);
    expect(isOpen()).toBe(false);
    button.click();
    await flush();
    $('.soroe-search').focus();
    expect(isOpen()).toBe(false);
    $('.soroe-search').blur();
  });

  test('the row menu gives the focus back to the row it was opened from', async () => {
    const row = $('[aria-labelledby="soroe-row-card--basic"]');
    row.focus();
    key('U', { code: 'KeyU', ctrlKey: true, shiftKey: true }, row);
    expect(focused().getAttribute('role')).toBe('menuitem');
    await press('Escape');
    expect(document.activeElement).toBe(row);
    key('U', { code: 'KeyU', ctrlKey: true, shiftKey: true }, row);
    await press('Tab');
    expect($$('.soroe-row-menu')).toEqual([]);
    expect(document.activeElement).toBe(row);
  });

  test('with tests to run it is a dialog, in which Tab goes round', async () => {
    const row = $('[aria-labelledby="soroe-row-Forms%2FButton"]');
    row.focus();
    key('U', { code: 'KeyU', ctrlKey: true, shiftKey: true }, row);
    const box = $('.soroe-row-menu');
    expect(box.getAttribute('role')).toBe('dialog');
    const start = focused();
    expect(box.contains(start)).toBe(true);
    await press('Tab');
    expect(box.contains(focused())).toBe(true);
    await press('ArrowUp');
    expect(focused()).toBe(start);
    await press('Escape');
    expect(document.activeElement).toBe(row);
  });
});

describe('controls', () => {
  const values: unknown[] = [];
  const draw = (argType: ArgType, value: unknown): HTMLElement => {
    const el = controlFor('size', argType, value, (v) => {
      values.push(v);
    });
    document.body.append(el);
    return el;
  };
  const drawn: HTMLElement[] = [];
  afterEach(() => {
    drawn.splice(0).forEach((el) => {
      el.remove();
    });
  });

  test.each([
    ['text', 'a'],
    ['text', 'a\nb'],
    ['number', 1],
    ['range', 1],
    ['boolean', true],
    ['date', 0],
    ['select', 'a'],
    ['multi-select', ['a']],
    ['radio', 'a'],
    ['check', ['a']],
    ['color', '#ffffff'],
    ['object', {}],
  ] as const)('a %s control (%p) has the name of its arg', (type, value) => {
    const el = draw({ name: 'Size', control: { type }, options: ['a', 'b'] }, value);
    drawn.push(el);
    expect([el, ...el.querySelectorAll('*')].map((x) => x.getAttribute('aria-label'))).toContain(
      'Size',
    );
  });

  test('text that is not JSON is refused with words, not only a color', () => {
    const el = draw({ control: 'object' }, { a: 1 });
    drawn.push(el);
    // An object opens as a tree: the JSON text is behind its button
    el.querySelector<HTMLElement>('button[aria-pressed]')?.click();
    const area = el.querySelector('textarea');
    if (area === null) throw new Error('no textarea');
    values.length = 0;
    area.value = '{';
    area.dispatchEvent(new Event('change'));
    const error = document.querySelector(`#${area.getAttribute('aria-describedby') ?? ''}`);
    expect([area.getAttribute('aria-invalid'), error?.textContent]).toEqual([
      'true',
      'This is not valid JSON, so it was not applied.',
    ]);
    area.value = '{"a":2}';
    area.dispatchEvent(new Event('change'));
    expect([area.getAttribute('aria-invalid'), error?.textContent]).toEqual([null, '']);
    expect(values).toEqual([{ a: 2 }]);
  });
});

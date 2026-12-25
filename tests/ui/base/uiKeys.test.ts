/** The keys of tabs and menus (packages/ui/src/keys.ts), on elements as the components draw them. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { h, menuBody, menuDetails } = await import('#ui');
const { onTabKey } = await import('#ui/keys');

afterEach(() => document.body.replaceChildren());

/** Presses a key where the focus is. Says whether the page may still use it. */
const press = (key: string, more: KeyboardEventInit = {}): boolean =>
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }),
  ) ?? false;
const focused = (): string => document.activeElement?.textContent ?? '';

describe('tabs', () => {
  const chosen: string[] = [];
  const row = (style = ''): HTMLElement => {
    chosen.length = 0;
    const tab = (title: string, disabled = false): HTMLElement =>
      h(
        'button',
        {
          role: 'tab',
          disabled,
          onClick: () => {
            chosen.push(title);
          },
          onKeydown: (e) => {
            if (e instanceof KeyboardEvent) onTabKey(e);
          },
        },
        title,
      );
    const el = h('div', { role: 'tablist', style }, tab('A'), tab('B', true), tab('C'), tab('D'));
    document.body.append(el);
    el.querySelector('button')?.focus();
    return el;
  };

  test('the arrows go round, over a disabled one, and choose', () => {
    row();
    ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft'].forEach((key) => {
      press(key);
    });
    expect(chosen).toEqual(['C', 'D', 'A', 'D']);
    expect(focused()).toBe('D');
  });

  test('Home and End go to the ends', () => {
    row();
    press('End');
    press('Home');
    expect(chosen).toEqual(['D', 'A']);
  });

  test('from right to left, the left arrow goes on', () => {
    row('direction: rtl');
    press('ArrowLeft');
    expect(chosen).toEqual(['C']);
    press('ArrowRight');
    expect(chosen).toEqual(['C', 'A']);
  });

  test('other keys and shortcuts are left to the page', () => {
    row();
    expect(press('a')).toBe(true);
    expect(press('ArrowRight', { altKey: true })).toBe(true);
    expect(chosen).toEqual([]);
    expect(press('ArrowRight')).toBe(false);
  });

  test('a tab outside a row does nothing', () => {
    const lone = h('button', {
      role: 'tab',
      onKeydown: (e) => {
        if (e instanceof KeyboardEvent) onTabKey(e);
      },
    });
    document.body.append(lone);
    lone.focus();
    expect(press('ArrowRight')).toBe(true);
  });
});

describe('a menu', () => {
  const done: string[] = [];
  function menu(role = 'menu'): { details: HTMLDetailsElement; summary: HTMLElement } {
    done.length = 0;
    const item = (title: string, itemRole = 'menuitem'): HTMLElement =>
      h(
        'button',
        {
          role: itemRole,
          onClick: () => {
            done.push(title);
          },
        },
        title,
      );
    const summary = h('summary', { tabindex: 0 }, 'Actions');
    const details = menuDetails(
      summary,
      menuBody({ role }, item('Copy'), item('Paste'), item('Pin', 'menuitemcheckbox')),
    );
    document.body.append(details, h('button', null, 'After'));
    summary.focus();
    return { details, summary };
  }

  test('the arrows open it and go round; letters, Home and End jump', () => {
    const { details } = menu();
    const seen = ['ArrowDown', 'ArrowUp', 'ArrowDown', 'p', 'p', 'p', 'End', 'Home'].map((key) => {
      press(key);
      return focused();
    });
    expect(seen).toEqual(['Copy', 'Pin', 'Copy', 'Paste', 'Pin', 'Paste', 'Pin', 'Copy']);
    expect(details.open).toBe(true);
  });

  test('closed, only the arrows are its keys', () => {
    const { details } = menu();
    expect(['p', 'Home', 'Escape'].map((key) => press(key))).toEqual([true, true, true]);
    expect(press('ArrowDown', { ctrlKey: true })).toBe(true);
    expect(details.open).toBe(false);
  });

  test('opened without a pointer, the focus goes to the first action', () => {
    const { details, summary } = menu();
    summary.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    expect(details.open).toBe(true);
    expect(focused()).toBe('Copy');
  });

  test('a click with the pointer is left to the browser', () => {
    const { summary } = menu();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
    summary.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    expect(focused()).toBe('Actions');
  });

  test('Escape and Tab close it and give the focus back; the page does not get Escape', () => {
    const { details } = menu();
    press('ArrowDown');
    expect(press('Escape')).toBe(false);
    expect([details.open, focused()]).toEqual([false, 'Actions']);
    press('ArrowDown');
    expect(press('Tab')).toBe(true); // the browser goes on from the button
    expect([details.open, focused()]).toEqual([false, 'Actions']);
  });

  test('an action closes it, a toggle does not', () => {
    const { details } = menu();
    press('ArrowUp');
    const click = (): boolean | undefined =>
      document.activeElement?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    click();
    expect(details.open).toBe(true);
    press('Home');
    click();
    expect(details.open).toBe(false);
    expect(done).toEqual(['Pin', 'Copy']);
  });

  test('a click or the focus elsewhere closes it', () => {
    const { details } = menu();
    details.open = true;
    const pressOn = (el: Element | null): boolean | undefined =>
      el?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    pressOn(details.querySelector('[role="menu"]'));
    expect(details.open).toBe(true);
    pressOn(document.body);
    expect(details.open).toBe(false);
    press('ArrowDown');
    document.querySelector<HTMLElement>('body > button')?.focus();
    expect(details.open).toBe(false);
  });

  test('a list of checkboxes keeps the arrows of the browser, and closes with Escape', () => {
    const { details } = menu('group');
    details.open = true;
    expect(press('ArrowDown')).toBe(true);
    expect(focused()).toBe('Actions');
    press('Escape');
    expect(details.open).toBe(false);
  });

  test('gone from the page, it stops listening', () => {
    const { details } = menu();
    details.remove();
    details.open = true;
    const click = (): boolean =>
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    click();
    document.body.append(details);
    click();
    expect(details.open).toBe(true);
  });
});

describe('a menu of a bar', () => {
  test('opens inside the window, and closes when the window loses the focus', () => {
    const summary = h('summary', null, 'Rendering');
    const body = menuBody({ role: 'group', style: 'position: fixed' }, 'Print styles');
    const details = menuDetails(summary, body);
    document.body.append(details);
    // The button is at the right end of the window (1024 px wide), low down
    summary.getBoundingClientRect = () => new DOMRect(1000, 700, 20, 28);
    body.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    expect([body.style.left, body.style.top]).toEqual(['816px', '660px']);
    globalThis.dispatchEvent(new Event('blur'));
    expect(details.open).toBe(false);
  });
});

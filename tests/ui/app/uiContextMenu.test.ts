/** What opens where it is asked for or pointed at: the context menu and the card of a link. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { open, standInForPopovers } from '../../chooseLists';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { placeAt } = await import('../../../packages/ui/jsx/lib/menuAt');

beforeEach(() => {
  standInForPopovers();
  // happy-dom lays nothing out: the window has a width, as in a browser
  Object.defineProperty(document.documentElement, 'clientWidth', {
    value: 1024,
    configurable: true,
  });
});
afterEach(clear);

describe('the place of a menu that opens at a point', () => {
  const window = { width: 300, height: 200 };
  const menu = { width: 100, height: 50 };
  test('is the point, where the menu fits', () => {
    expect(placeAt({ x: 40, y: 30 }, menu, window)).toEqual({ left: 40, top: 30 });
  });
  test('is moved back into the window at its right and lower edges, and never leaves at the others', () => {
    expect(placeAt({ x: 290, y: 190 }, menu, window)).toEqual({ left: 194, top: 144 });
    expect(placeAt({ x: 0, y: 0 }, menu, window)).toEqual({ left: 6, top: 6 });
    expect(placeAt({ x: 10, y: 10 }, { width: 500, height: 500 }, window)).toEqual({
      left: 6,
      top: 6,
    });
  });
});

describe('a context menu', () => {
  const chosen = mock();
  const ask = (target: Element, init: MouseEventInit = {}): MouseEvent => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    return event;
  };
  const key = (name: string): KeyboardEvent => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(event);
    return event;
  };
  const show = async (): Promise<void> => {
    chosen.mockClear();
    draw(ui.ContextMenu, {
      label: 'Actions for the file',
      className: 'mine',
      menu: [
        jsx(ui.MenuItem, { title: 'Duplicate', onClick: chosen }),
        jsx(ui.MenuItem, { title: 'Rename', onClick: chosen }),
        jsx(ui.MenuItem, { title: 'Show details', checked: true, onClick: chosen }),
      ],
      children: jsx('button', { id: 'file', children: 'report.pdf' }),
    });
    // The listeners come with the effect
    await flush(60);
  };
  const popup = (): HTMLElement => one('[popover]');
  const focused = (): string | undefined => document.activeElement?.textContent;

  test('is a named menu after what it belongs to, closed until it is asked for', async () => {
    await show();
    expect(one('.mine').lastElementChild).toBe(popup());
    // Closed from here, not by the browser: see `holdContextMenu`
    expect(popup().getAttribute('popover')).toBe('manual');
    expect(one('[role="menu"]').getAttribute('aria-label')).toBe('Actions for the file');
    expect(open.size).toBe(0);
  });
  test('opens at the pointer in place of the browser’s, with the focus on its first action', async () => {
    await show();
    const event = ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    expect(event.defaultPrevented).toBe(true);
    expect([...open]).toEqual([popup()]);
    expect([popup().style.left, popup().style.top]).toEqual(['40px', '30px']);
    expect(focused()).toBe('Duplicate');
  });
  test('asked for with the keyboard, it opens below what has the focus', async () => {
    await show();
    const file = one('#file');
    file.getBoundingClientRect = () => ({ left: 20, bottom: 50 }) as DOMRect;
    ask(file, { button: 0, clientX: 0, clientY: 0 });
    expect([popup().style.left, popup().style.top]).toEqual(['20px', '50px']);
  });
  test('asked for again elsewhere, it is closed first and opens there', async () => {
    await show();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    ask(one('#file'), { button: 2, clientX: 80, clientY: 60 });
    expect([...open]).toEqual([popup()]);
    expect([popup().style.left, popup().style.top]).toEqual(['80px', '60px']);
  });
  test('in the menu itself, the browser’s own is left alone', async () => {
    await show();
    expect(ask(one('[role="menuitem"]')).defaultPrevented).toBe(false);
    expect(open.size).toBe(0);
  });
  test('the arrows, Home, End and letters move in it, and the page does not get the key', async () => {
    await show();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    expect(key('ArrowDown').defaultPrevented).toBe(true);
    expect(focused()).toBe('Rename');
    key('End');
    expect(focused()).toBe('Show details');
    key('d');
    expect(focused()).toBe('Duplicate');
    expect(key('Enter').defaultPrevented).toBe(false);
  });
  test('an action closes it; one with a check mark leaves it open to choose more', async () => {
    await show();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    one('[role="menuitemcheckbox"]').click();
    expect(open.size).toBe(1);
    all('[role="menuitem"]')[1]?.click();
    expect(chosen).toHaveBeenCalledTimes(2);
    expect(open.size).toBe(0);
  });
  test.each([
    ['Tab', () => void key('Tab')],
    ['scrolling the page', () => void document.dispatchEvent(new Event('scroll'))],
    ['a window of another size', () => void globalThis.dispatchEvent(new Event('resize'))],
    ['the window losing the focus', () => void globalThis.dispatchEvent(new Event('blur'))],
  ])('%s closes it', async (_name, act) => {
    await show();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    act();
    expect(open.size).toBe(0);
  });
  test('Escape closes it alone, not what it is in, and the focus goes back to where it was', async () => {
    await show();
    one('#file').focus();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    const escape = key('Escape');
    expect([escape.defaultPrevented, open.size]).toEqual([true, 0]);
    expect(document.activeElement).toBe(one('#file'));
  });
  test('a press elsewhere closes it and leaves the focus to that press; a press in it does not', async () => {
    await show();
    one('#file').focus();
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    one('[role="menuitem"]').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(open.size).toBe(1);
    const focus = mock((): void => undefined);
    one('#file').focus = focus;
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(open.size).toBe(0);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(focus).toHaveBeenCalledTimes(1);
  });
  test('opened with nothing in focus, closing it gives the focus to nothing', async () => {
    await show();
    Object.defineProperty(document, 'activeElement', { value: null, configurable: true });
    ask(one('#file'), { button: 2, clientX: 40, clientY: 30 });
    Reflect.deleteProperty(document, 'activeElement');
    expect(() => key('Escape')).not.toThrow();
    expect(open.size).toBe(0);
  });
  test('taken away while open, it is closed and listens no more', async () => {
    await show();
    const file = one('#file');
    document.body.append(file.parentElement ?? file);
    ask(file, { button: 2, clientX: 40, clientY: 30 });
    clear();
    await waitFor(() => open.size === 0);
    expect(ask(file).defaultPrevented).toBe(false);
    file.parentElement?.remove();
  });
});

describe('the card of a link', () => {
  const show = async (align?: 'start' | 'center' | 'end'): Promise<void> => {
    draw(ui.HoverCard, {
      card: jsx('b', { children: 'Ada Lovelace' }),
      children: jsx('a', { href: '#ada', children: 'Ada' }),
      ...(align === undefined ? {} : { align }),
    });
    await flush(60);
  };
  test('comes after the link, says nothing of itself, and is closed', async () => {
    await show();
    const card = one('[popover]');
    expect(card.previousElementSibling).toBe(one('a'));
    expect([card.getAttribute('popover'), card.getAttribute('role')]).toEqual(['manual', null]);
    expect(card.textContent).toBe('Ada Lovelace');
    expect(open.size).toBe(0);
  });
  test('shows below the link while the pointer is on it, on the side it is given', async () => {
    await show('end');
    const card = one('[popover]');
    const link = one('a');
    link.getBoundingClientRect = () =>
      ({ left: 100, right: 140, top: 20, bottom: 40, width: 40 }) as DOMRect;
    Object.defineProperties(card, { offsetWidth: { value: 60 }, offsetHeight: { value: 30 } });
    one('span').dispatchEvent(new Event('pointerenter'));
    await waitFor(() => open.size === 1);
    expect([card.style.left, card.style.top]).toEqual(['80px', '46px']);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(open.size).toBe(0);
  });
});

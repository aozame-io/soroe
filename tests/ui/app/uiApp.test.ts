/** What an app is put together with: its layout, its toasts, its links, and what a form sends. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { linkOf, pageOf, type LinkClick } from '../../../packages/ui/jsx/lib/follow';
import type { ShowToast } from '../../../packages/ui/jsx/lib/useToast';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { jsx } = await import('#preact');

afterEach(clear);

/** A link on a page, and what a click on it is. */
function link(html: string): {
  el: HTMLAnchorElement;
  click: (over?: Partial<LinkClick>) => LinkClick;
} {
  const box = document.createElement('p');
  box.innerHTML = html;
  const el = box.querySelector('a');
  if (el === null) throw new Error('no link');
  const plain = { altKey: false, button: 0, ctrlKey: false, metaKey: false, shiftKey: false };
  return { el, click: (over = {}) => ({ ...plain, target: el.firstElementChild ?? el, ...over }) };
}

describe('which click on a link an app may take', () => {
  test('a plain one, also on what is in the link', () => {
    const { el, click } = link('<a href="/a"><b>A</b></a>');
    expect(linkOf(click())).toBe(el);
    expect(linkOf(click({ target: null }))).toBeUndefined();
  });
  test.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)('not with %s', (key) => {
    expect(linkOf(link('<a href="/a">A</a>').click({ [key]: true }))).toBeUndefined();
  });
  test('not with another button, to another window, or for a file', () => {
    expect(linkOf(link('<a href="/a">A</a>').click({ button: 1 }))).toBeUndefined();
    expect(linkOf(link('<a href="/a" target="_blank">A</a>').click())).toBeUndefined();
    expect(linkOf(link('<a href="/a" download>A</a>').click())).toBeUndefined();
    expect(linkOf(link('<a href="/a" target="_self">A</a>').click())).toBeDefined();
    expect(linkOf(link('<a>No address</a>').click())).toBeUndefined();
  });
  test('the page is as it is written, and only one of this site', () => {
    const page = (html: string) => pageOf(link(html).el);
    expect(page('<a href="/a?b=1#c">A</a>')).toBe('/a?b=1#c');
    expect(page('<a href="https://other.example/a">A</a>')).toBeUndefined();
    expect(page('<a href="mailto:a@example.com">A</a>')).toBeUndefined();
    expect(page('<a href="/a" rel="external">A</a>')).toBeUndefined();
    expect(page(`<a href="${location.pathname}${location.search}#there">A</a>`)).toBeUndefined();
  });
});

test('a provider without `navigate` leaves the links alone', () => {
  const navigate = mock();
  const children = <P extends object>(props: P) => ({ children: 'x', ...props });
  draw(ui.UiProvider, { navigate, ...children({}) });
  const a = document.createElement('a');
  a.href = '/there';
  one('[data-soroe-theme]').append(a);
  const press = (): boolean =>
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  expect(press()).toBe(false);
  expect(navigate.mock.calls).toEqual([['/there']]);
  a.addEventListener('click', (e) => e.preventDefault(), { once: true });
  press(); // the router's own link was faster
  expect(navigate).toHaveBeenCalledTimes(1);
  a.remove();
});

describe('the layout', () => {
  test('with pages: a way past them, a bar, and the content', () => {
    draw(ui.AppLayout, {
      title: 'Shop',
      nav: 'Pages',
      width: 's' as const,
      center: true,
      children: 'Hi',
    });
    const main = one('main');
    expect(one('a').getAttribute('href')).toBe(`#${main.id}`);
    expect(main.className).toBe('soroe-content is-s is-center');
    expect(one('header').textContent).toBe('Shop');
    expect(named('Menu').getAttribute('commandfor')).toBe(one('dialog').id);
  });
  test('alone it is only the content', () => {
    draw(ui.AppLayout, { children: 'Hi' });
    expect(all('header, dialog, a')).toEqual([]);
    expect(one('main').textContent).toBe('Hi');
  });
  test('without a title the bar is only for the button of the menu', () => {
    draw(ui.AppLayout, { nav: 'Pages' });
    expect(one('header').className).toBe('soroe-bar is-menu-only');
  });
});

describe('toasts', () => {
  test('come one below the other, and only the one that is closed goes', async () => {
    let toast: ShowToast | undefined;
    function Page() {
      toast = ui.useToast();
      return null;
    }
    draw(ui.Toasts, { children: jsx(Page, {}) });
    const first = toast;
    toast?.('One', { tone: 'danger' });
    toast?.('Two', { action: { label: 'Undo', onPress: () => undefined } });
    await flush();
    expect(one('[role="status"]').textContent).toBe('OneTwoUndo');
    all('[aria-label="Close"]')[0]?.click();
    await flush();
    expect(one('[role="status"]').textContent).toBe('TwoUndo');
    expect(toast).toBe(first);
  });
  test('wait while a modal dialog is open, behind which screen readers read nothing', async () => {
    let toast: ShowToast | undefined;
    function Page() {
      toast = ui.useToast();
      return null;
    }
    draw(ui.Toasts, { children: jsx(Page, {}) });
    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    // The DOM of the tests has no `:modal`. Real browsers are tried in e2e/uiApp.spec.ts
    const query = spyOn(document, 'querySelector').mockImplementation((selector: string) => {
      if (selector !== 'dialog:modal') throw new Error(`asked for ${selector}`);
      return dialog;
    });
    toast?.('Removed');
    query.mockRestore();
    await flush();
    expect(one('[role="status"]').textContent).toBe('');
    dialog.dispatchEvent(new Event('close'));
    await flush();
    // Not at once: a screen reader has to see the page again first
    expect(one('[role="status"]').textContent).toBe('');
    await waitFor(() => one('[role="status"]').textContent === 'Removed');
    dialog.remove();
  });
  test('do not wait for ever for a dialog that is taken off the page without closing', async () => {
    let toast: ShowToast | undefined;
    function Page() {
      toast = ui.useToast();
      return null;
    }
    draw(ui.Toasts, { children: jsx(Page, {}) });
    const dialogs = [document.createElement('dialog'), document.createElement('dialog')];
    document.body.append(...dialogs);
    // The last one that is on the page is on top
    const query = spyOn(document, 'querySelector').mockImplementation(
      () => dialogs.findLast((dialog) => dialog.isConnected) ?? null,
    );
    toast?.('Removed');
    dialogs[1]?.remove();
    await flush(400);
    // The other one is still open
    const text = (): string => all('[role="status"]')[0]?.textContent ?? '';
    expect(text()).toBe('');
    dialogs[0]?.remove();
    await waitFor(() => text() === 'Removed');
    query.mockRestore();
  });
  test('need their place in the app', () => {
    function Page() {
      ui.useToast();
      return null;
    }
    expect(() => draw(Page, {})).toThrow('<Toasts>');
  });
});

describe('a busy button', () => {
  test('keeps its name and the focus, and neither runs nor sends', () => {
    const onClick = mock();
    draw(ui.Button, { busy: true, type: 'submit' as const, onClick, children: 'Save' });
    const button = one('button');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.hasAttribute('disabled')).toBe(false);
    expect(button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(
      false,
    );
    expect(onClick).not.toHaveBeenCalled();
    draw(ui.Button, { onClick, children: 'Save' });
    one('button').click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(one('button').hasAttribute('aria-busy')).toBe(false);
  });
});

describe('asking before a form is sent', () => {
  const props = { id: 'gone', title: 'Delete?', description: 'For good.', confirmLabel: 'Delete' };
  test('it posts to the address, with what is hidden in it', () => {
    draw(ui.ConfirmDialog, { ...props, action: '/delete', children: 'more' });
    const form = one('form');
    expect([form.getAttribute('action'), form.getAttribute('method')]).toEqual(['/delete', 'post']);
    expect(form.textContent).toBe('moreCancelDelete');
    expect(all('button').map((el) => el.getAttribute('type'))).toEqual(['button', 'submit']);
    const dialog = one('dialog') as HTMLDialogElement;
    dialog.showModal();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(dialog.open).toBe(false);
  });
  test('without one it only closes', () => {
    draw(ui.ConfirmDialog, props);
    expect(all('form')).toEqual([]);
    expect(all('button').map((el) => el.getAttribute('command'))).toEqual(['close', 'close']);
  });
});

test('a checkbox without `checked` is kept by the browser', () => {
  draw(ui.Choice, { type: 'checkbox' as const, name: 'gift', children: 'A gift' });
  const box = one('input') as HTMLInputElement;
  box.click();
  draw(ui.Choice, { type: 'checkbox' as const, name: 'gift', children: 'Still a gift' });
  expect(box.checked).toBe(true);
});

test('a drawer closes when a link in it is followed, and stays for anything else', async () => {
  draw(ui.Drawer, { id: 'pages', title: 'Pages', children: 'Orders' });
  const drawer = one('dialog') as HTMLDialogElement;
  const a = document.createElement('a');
  a.href = '#orders';
  drawer.append(a);
  const press = (on: Element, init: MouseEventInit = {}): boolean => {
    if (!drawer.open) drawer.showModal();
    on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
    return drawer.open;
  };
  // It listens from the first effect on, which has no fixed time
  // oxlint-disable-next-line no-restricted-syntax -- one try after another
  for (let i = 0; i < 50 && press(a); i += 1) await flush(); // oxlint-disable-line no-await-in-loop -- one try after another
  expect(press(a)).toBe(false);
  expect(press(drawer)).toBe(true);
  expect(press(a, { ctrlKey: true })).toBe(true);
});

describe('an app on a phone', () => {
  const tabs = jsx(ui.BottomNav, {
    label: 'Main pages',
    items: [
      { title: 'Orders', href: '/orders', icon: jsx('svg', {}), current: true },
      { title: 'Account', href: '/account', icon: jsx('svg', {}) },
    ],
  });

  test('the bar at the bottom is a named list of links, and says which page is shown', () => {
    draw(ui.BottomNav, tabs.props);
    expect(one('nav').getAttribute('aria-label')).toBe('Main pages');
    expect(all('nav li a').map((a) => [a.textContent, a.getAttribute('aria-current')])).toEqual([
      ['Orders', 'page'],
      ['Account', null],
    ]);
    expect(all('nav a svg')).toHaveLength(2);
  });

  test('the app has it after the content, and only when it is given', () => {
    draw(ui.AppLayout, { title: 'Shop', children: 'x' });
    expect(all('nav')).toEqual([]);
    draw(ui.AppLayout, { title: 'Shop', tabs, children: 'x' });
    const main = one('main');
    const bar = one('nav');
    expect(main.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });

  test('a link back is at the start of the bar, with a name, and makes a bar by itself', () => {
    draw(ui.AppLayout, { back: { href: '/orders', label: 'Back to the orders' }, children: 'x' });
    const back = one('header a');
    expect([back.getAttribute('href'), back.getAttribute('aria-label')]).toEqual([
      '/orders',
      'Back to the orders',
    ]);
    expect(one('header').firstElementChild).toBe(back);
  });
});

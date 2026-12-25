/** What shows over the page: where it goes, when it shows, and what takes it away. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { placeFor } = await import('../../../packages/ui/jsx/lib/popup');

// happy-dom has no popovers: this is what the components use of them
const open = new Set<Element>();
beforeEach(() => {
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      open.add(this);
    },
    hidePopover(this: HTMLElement) {
      open.delete(this);
    },
  });
});

afterEach(() => {
  render(null, document.body);
  open.clear();
});

const draw = (view: ComponentChildren): void => render(view, document.body);
const fire = (el: EventTarget | null, event: Event): boolean => el?.dispatchEvent(event) ?? false;

describe('the place of a popup', () => {
  const window = { width: 300, height: 200 };
  const popup = { width: 100, height: 50 };
  const at = (left: number, top: number) => ({
    left,
    top,
    width: 40,
    right: left + 40,
    bottom: top + 20,
  });
  test('beside its button, on the other side when there is no room', () => {
    const below = { side: 'below', align: 'start' } as const;
    expect(placeFor(at(100, 20), popup, below, window)).toEqual({ left: 100, top: 46 });
    expect(placeFor(at(100, 170), popup, below, window)).toEqual({ left: 100, top: 114 });
    const above = { side: 'above', align: 'center' } as const;
    expect(placeFor(at(100, 100), popup, above, window)).toEqual({ left: 70, top: 44 });
    expect(placeFor(at(100, 20), popup, above, window)).toEqual({ left: 70, top: 46 });
  });
  test('never out of the window', () => {
    const end = { side: 'below', align: 'end' } as const;
    expect(placeFor(at(0, 0), popup, end, window).left).toBe(6);
    const start = { side: 'below', align: 'start' } as const;
    expect(placeFor(at(260, 0), popup, start, window).left).toBe(194);
    const tall = { width: 100, height: 500 };
    expect(placeFor(at(0, 100), tall, start, window).top).toBe(126);
  });
});

describe('a tooltip', () => {
  const tooltip = async (): Promise<{ anchor: HTMLElement; button: HTMLElement }> => {
    draw(
      jsx(ui.Tooltip, {
        text: 'More',
        children: (control) => jsx(ui.Button, { ...control, children: 'Save' }),
      }),
    );
    await flush(60);
    const button = document.querySelector('button');
    const anchor = button?.parentElement;
    if (button === null || !(anchor instanceof HTMLElement)) throw new Error('nothing was drawn');
    return { anchor, button };
  };

  test('describes the control, and shows for the focus until Escape', async () => {
    const { anchor, button } = await tooltip();
    // happy-dom does not know :focus-visible
    let isKeyboard = false;
    Object.assign(anchor, {
      querySelector: () => (isKeyboard ? button : null),
    });
    const tip = document.querySelector('[role="tooltip"]');
    expect(button.getAttribute('aria-describedby')).toBe(tip?.id ?? '');
    button.focus();
    expect(open.size).toBe(0);
    button.blur();
    isKeyboard = true;
    button.focus();
    expect([...open].map((el) => el.id)).toEqual([tip?.id ?? '']);
    const key = (name: string): boolean =>
      fire(button, new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
    expect([key('a'), open.size]).toEqual([true, 1]);
    expect([key('Escape'), open.size]).toEqual([false, 0]);
    expect(key('Escape')).toBe(true);
  });

  test('waits for the pointer to stay, and for it to be gone', async () => {
    const { anchor } = await tooltip();
    fire(anchor, new Event('pointerenter'));
    fire(anchor, new Event('pointerleave'));
    await flush(450);
    expect(open.size).toBe(0);
    fire(anchor, new Event('pointerenter'));
    await flush(450);
    expect(open.size).toBe(1);
    fire(anchor, new Event('pointerleave'));
    await flush(200);
    expect(open.size).toBe(0);
  });

  test('goes with its control', async () => {
    const { button } = await tooltip();
    button.focus();
    render(null, document.body);
    await flush(60);
    expect(fire(document, new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))).toBe(
      true,
    );
  });
});

test('a popover is opened by the browser, and named', async () => {
  draw([
    jsx(ui.Popover, { label: 'Size…', title: 'Size', children: 'x' }),
    jsx(ui.Popover, { label: 'More', icon: 'cog', title: 'More', children: 'y' }),
  ]);
  await flush(60);
  const buttons = [...document.querySelectorAll('button')];
  const panels = [...document.querySelectorAll('[role="dialog"]')];
  expect(buttons.map((el) => el.getAttribute('commandfor'))).toEqual(panels.map((el) => el.id));
  expect(panels.map((el) => el.getAttribute('aria-label'))).toEqual(['Size', 'More']);
  const [panel] = panels;
  if (!(panel instanceof HTMLElement)) throw new Error('no panel');
  const isOpen = { now: true };
  Object.assign(panel, { matches: () => isOpen.now });
  fire(panel, new Event('toggle'));
  expect(panel.style.top).toBe('6px');
  isOpen.now = false;
  panel.style.top = '';
  fire(panel, new Event('toggle'));
  dispatchEvent(new Event('resize'));
  expect(panel.style.top).toBe('');
  isOpen.now = true;
  fire(panel, new Event('toggle'));
  render(null, document.body);
  await flush(60);
  panel.style.top = '1px';
  dispatchEvent(new Event('resize'));
  expect(panel.style.top).toBe('1px');
});

test('a drawer and a question are dialogs, and each button says what it does', () => {
  let done = 0;
  draw([
    jsx(ui.Drawer, { id: 'd', title: 'Pages', side: 'start', closeLabel: 'Close', children: 'x' }),
    jsx(ui.ConfirmDialog, {
      id: 'c',
      title: 'Delete it?',
      description: 'For good.',
      cancelLabel: 'Cancel',
      confirmLabel: 'Delete',
      onConfirm: () => {
        done += 1;
      },
    }),
  ]);
  const buttons = [...document.querySelectorAll('button')];
  expect(buttons.map((el) => el.getAttribute('commandfor'))).toEqual(['d', 'c', 'c']);
  expect(document.querySelector('#c')?.getAttribute('role')).toBe('alertdialog');
  buttons.at(-1)?.click();
  expect(done).toBe(1);
});

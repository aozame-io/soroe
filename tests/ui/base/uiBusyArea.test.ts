/** BusyArea: what it stops while what the user did is under way, what it lets through, and the page form. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { BLOCKED, keepsWorking } = await import('../../../packages/ui/jsx/lib/busyEvents');

afterEach(clear);

const fire = (el: Element, type: string, init: KeyboardEventInit = {}): Event => {
  const e =
    type === 'keydown'
      ? new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init })
      : new Event(type, { bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
};
const nothing = (): void => undefined;
const form = (onClick: () => void) =>
  jsx('button', { type: 'button', id: 'save', onClick, children: 'Save' });

describe('an area that is busy', () => {
  test('says so, and stops presses, keys that type, and the sending of a form', async () => {
    const onClick = mock((): void => undefined);
    draw(ui.BusyArea, { busy: true, label: 'Saving', children: form(onClick) });
    await flush(60);
    expect(one('.soroe-area').getAttribute('aria-busy')).toBe('true');
    expect(one('[role="status"]').textContent).toBe('Saving');
    one('#save').click();
    expect(onClick).not.toHaveBeenCalled();
    BLOCKED.forEach((type) => {
      const init = type === 'keydown' ? { key: 'a' } : {};
      expect([type, fire(one('#save'), type, init).defaultPrevented]).toEqual([type, true]);
    });
  });
  test('lets the focus move on, and Escape reach what is around it', async () => {
    draw(ui.BusyArea, { busy: true, children: form(nothing) });
    await flush(60);
    ['Tab', 'Escape', 'F6'].forEach((key) => {
      expect([key, fire(one('#save'), 'keydown', { key }).defaultPrevented]).toEqual([key, false]);
    });
    expect(fire(one('#save'), 'keydown', { key: 'Enter' }).defaultPrevented).toBe(true);
    // Events it does not know change nothing, and go on
    expect(fire(one('#save'), 'focusin').defaultPrevented).toBe(false);
  });
  test('without a label and a way to cancel it shows no sign, and says nothing', async () => {
    draw(ui.BusyArea, { busy: true, children: form(nothing) });
    await flush(60);
    expect(all('[data-busy-works]')).toEqual([]);
    expect(one('[role="status"]').textContent).toBe('');
  });
  test('the button that cancels is the one thing that works, with its own words', async () => {
    const onCancel = mock();
    draw(ui.BusyArea, { busy: true, label: 'Saving', onCancel, children: form(nothing) });
    await flush(60);
    const cancel = one('[data-busy-works] button');
    expect(cancel.textContent).toBe('Cancel');
    cancel.click();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(keepsWorking(fire(cancel, 'click'))).toBe(true);
    clear();
    draw(ui.BusyArea, { busy: true, onCancel, cancelLabel: 'Stop', children: null });
    expect(one('[data-busy-works]').textContent).toBe('Stop');
  });
});

describe('an area that is not busy', () => {
  test('is as if it were not there, from the moment the page says so', async () => {
    const onClick = mock((): void => undefined);
    draw(ui.BusyArea, { busy: false, label: 'Saving', className: 'mine', children: form(onClick) });
    await flush(60);
    expect(one('.soroe-area').hasAttribute('aria-busy')).toBe(false);
    expect(one('.soroe-area').classList.contains('mine')).toBe(true);
    expect(one('[role="status"]').textContent).toBe('');
    one('#save').click();
    expect(onClick).toHaveBeenCalledTimes(1);
    // The same listeners serve both states: they read the attribute, not an effect that comes later
    one('.soroe-area').setAttribute('aria-busy', 'true');
    one('#save').click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('the whole page', () => {
  const stubDialog = (): void => {
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
  };
  test('is a modal dialog with the label as its name, open while busy', async () => {
    stubDialog();
    draw(ui.BusyArea, { page: true, busy: true, label: 'Paying' });
    await flush(60);
    const dialog = one('dialog');
    expect([dialog.hasAttribute('open'), dialog.getAttribute('aria-label')]).toEqual([
      true,
      'Paying',
    ]);
    expect(one('[role="status"]').textContent).toBe('Paying');
    expect(all('button')).toEqual([]);
    clear();
    draw(ui.BusyArea, { page: true, busy: false });
    await flush(60);
    expect([one('dialog').hasAttribute('open'), one('dialog').getAttribute('aria-label')]).toEqual([
      false,
      'Loading',
    ]);
  });
  test('one press of Escape cancels once, and never reaches the `cancel` of the dialog', async () => {
    stubDialog();
    const onCancel = mock((): void => undefined);
    draw(ui.BusyArea, { page: true, busy: true, label: 'Paying', onCancel });
    await flush(60);
    expect(fire(one('dialog'), 'keydown', { key: 'Escape' }).defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
    // Held down it is still one press, and it goes on being stopped
    const held = fire(one('dialog'), 'keydown', { key: 'Escape', repeat: true });
    expect(held.defaultPrevented).toBe(true);
    // A press beside the sign leaves the focus on the page
    expect(fire(document.body, 'keydown', { key: 'Escape' }).defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(2);
    // Other keys, and what lies above it, such as a toast, are not its business
    expect(fire(one('dialog'), 'keydown', { key: 'a' }).defaultPrevented).toBe(false);
    const above = document.createElement('button');
    document.body.append(above);
    expect(fire(above, 'keydown', { key: 'Escape' }).defaultPrevented).toBe(false);
    above.remove();
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
  test('asked in another way it cancels too, and closed all the same it opens again', async () => {
    stubDialog();
    const onCancel = mock((): void => undefined);
    draw(ui.BusyArea, { page: true, busy: true, label: 'Paying', onCancel });
    await flush(60);
    const dialog = one('dialog');
    expect(fire(dialog, 'cancel').defaultPrevented).toBe(true);
    expect(onCancel).toHaveBeenCalledTimes(1);
    // The word of an earlier closing comes late, when it is open again: nothing was asked
    fire(dialog, 'close');
    expect(onCancel).toHaveBeenCalledTimes(1);
    dialog.removeAttribute('open');
    fire(dialog, 'close');
    expect([dialog.hasAttribute('open'), onCancel.mock.calls.length]).toEqual([true, 2]);
    // When it is over it closes for good, and listens no more
    draw(ui.BusyArea, { page: true, busy: false, label: 'Paying', onCancel });
    await flush(60);
    fire(dialog, 'close');
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(fire(dialog, 'keydown', { key: 'Escape' }).defaultPrevented).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(2);
    clear();
    draw(ui.BusyArea, { page: true, busy: true });
    await flush(60);
    expect(fire(one('dialog'), 'cancel').defaultPrevented).toBe(true);
  });
});

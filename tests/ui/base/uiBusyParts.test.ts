/** What the parts do while something the user did is under way, and after it failed. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { SearchIcon } from '../../../packages/icons/src/icons';
import type { ConfirmDialogProps, InlineEditProps } from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const SEARCH = jsx(SearchIcon, {});

afterEach(clear);
/** Sends a key or another event that can be stopped, and says whether it was. */
const isStopped = (on: Element, event: Event): boolean => {
  on.dispatchEvent(event);
  return event.defaultPrevented;
};
const escape = (): KeyboardEvent =>
  new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });

describe('a dialog to confirm', () => {
  const onConfirm = mock<() => void>();
  const ask: ConfirmDialogProps = {
    id: 'ask',
    title: 'Delete it?',
    description: 'For good.',
    confirmLabel: 'Delete',
    onConfirm,
  };
  const dialog = (): HTMLDialogElement => one('dialog') as HTMLDialogElement;
  const button = (name: string): HTMLButtonElement =>
    all('button').find((el) => el.textContent === name) as HTMLButtonElement;
  /** Draws it open, as after a press on the button that opens it. */
  const open = async (props: Partial<ConfirmDialogProps>): Promise<void> => {
    draw(ui.ConfirmDialog, { ...ask, ...props });
    await flush(60);
    if (!dialog().open) dialog().showModal();
  };

  test('without `busy` the button closes it; with it, `false` too, the dialog stays', async () => {
    await open({});
    expect(button('Delete').getAttribute('commandfor')).toBe('ask');
    await open({ busy: false });
    expect(button('Delete').hasAttribute('commandfor')).toBe(false);
    expect(button('Cancel').getAttribute('commandfor')).toBe('ask');
  });
  test('while busy nothing in it works, and neither does Escape', async () => {
    await open({ busy: true });
    onConfirm.mockClear();
    button('Delete').click();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(button('Delete').getAttribute('aria-busy')).toBe('true');
    expect(button('Cancel').disabled).toBe(true);
    expect(isStopped(button('Delete'), escape())).toBe(true);
    expect(isStopped(dialog(), new Event('cancel', { cancelable: true }))).toBe(true);
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    expect(isStopped(button('Delete'), tab)).toBe(false);
  });
  test('it closes when that went well, and Escape works again', async () => {
    await open({ busy: true });
    await open({ busy: true });
    draw(ui.ConfirmDialog, { ...ask, busy: false });
    await waitFor(() => !dialog().open);
    expect(isStopped(dialog(), new Event('cancel', { cancelable: true }))).toBe(false);
  });
  test('it stays when that failed, and says why until it is closed or tried again', async () => {
    const error = 'It could not be deleted.';
    await open({ busy: true });
    draw(ui.ConfirmDialog, { ...ask, busy: false, error });
    await flush(60);
    expect(dialog().open).toBe(true);
    expect(one('[role="alert"]').textContent).toBe(error);
    draw(ui.ConfirmDialog, { ...ask, busy: true, error });
    await flush(60);
    expect(one('[role="alert"]').textContent).toBe('');
    draw(ui.ConfirmDialog, { ...ask, busy: false, error });
    await flush(60);
    expect(one('[role="alert"]').textContent).toBe(error);
    dialog().close();
    await waitFor(() => one('[role="alert"]').textContent === '');
  });
  test('a form in it stays open too, when `busy` is given', async () => {
    const submit = (): void => {
      one('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    };
    await open({ action: '/delete', busy: false });
    submit();
    expect(dialog().open).toBe(true);
    draw(ui.ConfirmDialog, { ...ask, action: '/delete', busy: undefined });
    submit();
    expect(dialog().open).toBe(false);
  });
});

describe('text that is edited where it stands', () => {
  const edit: InlineEditProps = {
    label: 'Title',
    value: 'Report',
    onSave: mock<(value: string) => void>(),
  };
  const field = (): HTMLInputElement => one('input') as HTMLInputElement;
  const start = async (): Promise<void> => {
    one('button').click();
    await waitFor(() => all('input').length === 1 && document.activeElement === field());
  };
  const save = async (text: string, key = 'Enter'): Promise<void> => {
    field().value = text;
    field().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await waitFor(() => all('button').length === 1);
  };

  test('shows the new text while it is saved, and does not start again', async () => {
    draw(ui.InlineEdit, edit);
    await start();
    await save('Plan');
    draw(ui.InlineEdit, { ...edit, busy: true });
    expect(one('button').textContent).toBe('Plan');
    expect(one('button').getAttribute('aria-busy')).toBe('true');
    one('button').click();
    await flush(60);
    expect(all('input')).toEqual([]);
  });
  test('after a failure the old text is back, and the field starts with the new one', async () => {
    const onSave = mock();
    const error = 'It could not be saved.';
    draw(ui.InlineEdit, { ...edit, onSave });
    await start();
    await save('Plan');
    draw(ui.InlineEdit, { ...edit, onSave, busy: true });
    draw(ui.InlineEdit, { ...edit, onSave, error });
    expect([one('button').textContent, one('[role="alert"]').textContent]).toEqual([
      'Report',
      error,
    ]);
    expect(one('button').getAttribute('aria-describedby')).toBe(one('[role="alert"]').id);
    await start();
    expect([field().value, field().getAttribute('aria-invalid')]).toEqual(['Plan', 'true']);
    // The same text once more is another try
    await save('Plan');
    expect(onSave.mock.calls).toEqual([['Plan'], ['Plan']]);
    // Escape leaves it as it was, and the error with it
    await start();
    await save('Plan', 'Escape');
    expect(one('[role="alert"]').textContent).toBe('');
    await start();
    expect(field().value).toBe('Report');
  });
});

describe('a place to drop files', () => {
  const drop = (files: File[]): boolean => {
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.assign(event, { dataTransfer: { types: ['Files'], files } });
    return isStopped(one('[role="group"]'), event);
  };
  test('takes no more while busy, keeps the focus, and does not let the page go', () => {
    const onFiles = mock();
    draw(ui.DropZone, { title: 'Drop here', onFiles, busy: true });
    const input = one('input') as HTMLInputElement;
    expect(one('[role="group"]').getAttribute('aria-busy')).toBe('true');
    expect([input.disabled, input.getAttribute('aria-disabled')]).toEqual([false, 'true']);
    expect(isStopped(input, new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(
      true,
    );
    expect(drop([new File(['x'], 'a.txt')])).toBe(true);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onFiles).not.toHaveBeenCalled();
    draw(ui.DropZone, { title: 'Drop here', onFiles, busy: false });
    drop([new File(['x'], 'a.txt')]);
    expect(onFiles).toHaveBeenCalledTimes(1);
  });
});

test('a switch and a button with an icon do nothing while busy, and keep the focus', async () => {
  const onChange = mock();
  draw(ui.Switch, { children: 'Mail', busy: true, onChange });
  const input = one('input') as HTMLInputElement;
  await flush(60);
  input.click();
  expect([input.checked, input.disabled, input.getAttribute('aria-busy')]).toEqual([
    false,
    false,
    'true',
  ]);
  expect(onChange).not.toHaveBeenCalled();
  clear();
  const onClick = mock();
  draw(ui.IconButton, { icon: SEARCH, label: 'Like', busy: true, onClick });
  named('Like').click();
  expect(onClick).not.toHaveBeenCalled();
  expect(named('Like').getAttribute('aria-disabled')).toBe('true');
  draw(ui.IconButton, { icon: SEARCH, label: 'Like', onClick });
  named('Like').click();
  expect(onClick).toHaveBeenCalledTimes(1);
});

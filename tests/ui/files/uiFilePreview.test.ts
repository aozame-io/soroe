/** A file over the whole window, the sign of a file, and the bar for the chosen ones. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { FileItem, FilePreviewProps, SelectionBarProps } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});
afterEach(clear);

describe('a preview', () => {
  const FILES: readonly FileItem[] = [
    { id: 'f', name: 'Photos', kind: 'folder' },
    { id: 'a', name: 'a.png' },
    { id: 'b', name: 'b.zip' },
    { id: 'c', name: 'c.png' },
  ];
  type Props = FilePreviewProps<FileItem>;
  const show = async (more: Partial<Props> = {}) => {
    const onCurrent = mock((_id: string | undefined): void => undefined);
    draw<Props>(ui.FilePreview<FileItem>, {
      items: FILES,
      current: 'a',
      onCurrent,
      children: ({ name }) => (name.endsWith('.png') ? `inside ${name}` : undefined),
      actions: ({ id }) => `actions of ${id}`,
      ...more,
    });
    await flush(60);
    return onCurrent;
  };
  const key = (k: string, el: Element = one('dialog')): boolean => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };

  test('is a dialog with the name, the content, the actions, and the place among the files', async () => {
    await show();
    expect([one('dialog').hasAttribute('open'), one('dialog').getAttribute('aria-label')]).toEqual([
      true,
      'a.png',
    ]);
    expect(one('.soroe-content').textContent).toBe('inside a.png');
    expect(one('.soroe-actions').textContent).toBe('actions of a');
    // The folder is none of them
    expect(one('.soroe-place').textContent).toBe('1 of 3');
    expect(one('[role="status"]').textContent).toBe('a.png, 1 of 3');
    await show({ current: 'b' });
    expect(one('.soroe-content').textContent).toContain('There is no preview for this file.');
  });
  test('turns with the buttons and the arrows, and stops at the ends', async () => {
    const first = await show();
    named('Previous file').click();
    expect(key('ArrowLeft')).toBe(true);
    expect(first).not.toHaveBeenCalled();
    named('Next file').click();
    key('ArrowRight');
    expect(first.mock.calls).toEqual([['b'], ['b']]);
    expect(key('a')).toBe(false);
    const last = await show({ current: 'c' });
    expect(named('Next file').getAttribute('aria-disabled')).toBe('true');
    named('Next file').click();
    expect(last).not.toHaveBeenCalled();
  });
  test('leaves the arrows to a field in the file', async () => {
    const onCurrent = await show();
    const input = document.createElement('input');
    one('.soroe-content').append(input);
    expect(key('ArrowRight', input)).toBe(false);
    expect(onCurrent).not.toHaveBeenCalled();
    input.remove();
  });
  test('asks to be closed, and is closed without a file', async () => {
    const onCurrent = await show();
    named('Close').click();
    expect(onCurrent.mock.calls).toEqual([[undefined]]);
    await show();
    await show({ current: undefined });
    expect([one('dialog').hasAttribute('open'), one('dialog').textContent]).toEqual([false, '']);
  });
  test('has no buttons to turn for one file', async () => {
    await show({ items: FILES.slice(1, 2) });
    expect(all('.soroe-turn')).toEqual([]);
  });
});

describe('the sign of a file', () => {
  test('is its picture, and the sign of its kind where that does not load', async () => {
    draw(ui.FileThumbnail, { name: 'a.png', src: 'a.jpg', size: 'l' as const, className: 'mine' });
    expect(one('.soroe-thumbnail').className).toBe('soroe-thumbnail is-l mine');
    expect([all('svg').length, one('.soroe-thumbnail').textContent]).toEqual([0, 'Picture']);
    one('img').dispatchEvent(new Event('error'));
    await flush(60);
    expect([all('img').length, all('svg').length]).toEqual([0, 1]);
    // Another picture gets its own try
    draw(ui.FileThumbnail, { name: 'a.png', src: 'b.jpg' });
    expect(all('img').length).toBe(1);
  });
  test('says the kind', () => {
    draw(ui.FileThumbnail, { name: 'Photos', kind: 'folder' as const, size: 's' as const });
    expect(one('.soroe-thumbnail').textContent).toBe('Folder');
  });
});

describe('the bar for the chosen', () => {
  const show = async (count: number, more: Partial<SelectionBarProps> = {}): Promise<void> => {
    draw(ui.SelectionBar, {
      count,
      onClear: () => {},
      children: 'Delete',
      idle: 'Filters',
      ...more,
    });
    await flush(60);
  };
  test('says how many, with the actions; with none it shows what the app put there', async () => {
    await show(0);
    expect([one('.soroe-bar').textContent, one('[role="status"]').textContent]).toEqual([
      'Filters',
      '',
    ]);
    await show(2);
    expect(one('.soroe-count').textContent).toBe('2 selected');
    expect(one('.soroe-actions').textContent).toBe('Delete');
    expect(one('[role="status"]').textContent).toBe('2 selected');
  });
  test('keeps the focus when the button that was pressed goes away', async () => {
    const onClear = mock((): void => undefined);
    await show(2, { onClear });
    named('Clear the selection').focus();
    named('Clear the selection').click();
    expect(onClear).toHaveBeenCalledTimes(1);
    await show(0);
    expect(document.activeElement).toBe(one('.soroe-bar'));
  });
});

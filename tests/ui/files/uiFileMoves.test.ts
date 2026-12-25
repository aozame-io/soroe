/** The menu of a file, moving it into a folder, and files dropped from outside. */
import { describe, expect, mock, test } from 'bun:test';

import type { DroppedFile, FileItem } from '../../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../../dom';
import { all, named, one } from '../../stage';
import { chosen, FILES, idsIn, pointer, row, setupFiles, show } from './fileList';

setupDom();
setupFiles();

describe('the menu', () => {
  const menu = (some: FileItem[]) => some.map(({ id }) => id).join('+');
  const list = (): HTMLElement => one('[role="menu"]');
  test('opens with the button, for all chosen files when the file is one of them', async () => {
    await show({ menu, selected: ['b', 'n'] });
    named('Actions for Budget.xlsx').click();
    await flush(60);
    expect([list().textContent, list().getAttribute('aria-label')]).toEqual([
      'b+n',
      'Actions for Budget.xlsx',
    ]);
    named('Actions for Photos').click();
    await flush(60);
    expect([list().textContent, chosen()]).toEqual(['p', 'p']);
  });
  test('opens with a right click and the menu key, not beside the files', async () => {
    await show({ menu });
    const ask = async (el: Element, more: MouseEventInit): Promise<boolean> => {
      const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...more });
      el.dispatchEvent(e);
      await flush(60);
      return e.defaultPrevented;
    };
    expect(await ask(row('n'), { button: 2, clientX: 5, clientY: 5 })).toBe(true);
    expect(list().textContent).toBe('n');
    expect(await ask(row('b'), { button: 0 })).toBe(true);
    expect(list().textContent).toBe('b');
    expect(await ask(one('[role="columnheader"]'), { button: 2, clientX: 1 })).toBe(false);
    expect(list().textContent).toBe('b');
  });
});

describe('moving', () => {
  /** What is below the pointer, for the browser. */
  const over = (el: Element): void => {
    document.elementFromPoint = () => el;
  };
  const drag = async (from: string, to: string, more: PointerEventInit = {}): Promise<void> => {
    over(row(to));
    row(from).dispatchEvent(pointer('pointerdown', 0, 0, more));
    dispatchEvent(pointer('pointermove', 30, 30));
    await flush(60);
  };
  test('a drag onto a folder moves all chosen files, and is no press', async () => {
    const onMove = mock((_files: FileItem[], _to: FileItem): void => undefined);
    await show({ onMove, selected: ['b', 'n', 's'] });
    await drag('b', 'p');
    expect(one('.is-moved').textContent).toBe('2 items');
    expect(row('p').className).toContain('is-over');
    dispatchEvent(pointer('pointerup', 30, 30));
    row('b').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    await flush(60);
    expect([idsIn(onMove), onMove.mock.calls[0]?.[1].id]).toEqual([[['b', 'n']], 'p']);
    expect([chosen(), all('.is-moved')]).toEqual(['bns', []]);
  });
  test('nothing moves onto a file, into itself, with a finger, or once Escape was pressed', async () => {
    const onMove = mock((_files: FileItem[], _to: FileItem): void => undefined);
    await show({ onMove });
    await drag('b', 'n');
    expect(one('.is-moved').textContent).toBe('Budget.xlsx');
    dispatchEvent(pointer('pointerup', 30, 30));
    await drag('p', 'p');
    dispatchEvent(pointer('pointerup', 30, 30));
    await drag('b', 'p', { pointerType: 'touch' });
    dispatchEvent(pointer('pointerup', 30, 30));
    await drag('s', 'p');
    dispatchEvent(pointer('pointerup', 30, 30));
    await drag('b', 'p');
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    dispatchEvent(pointer('pointerup', 30, 30));
    await flush(60);
    expect(onMove).not.toHaveBeenCalled();
  });
  test('near the edge of a long list it scrolls, and what comes under the pointer takes it', async () => {
    const onMove = mock((_files: FileItem[], _to: FileItem): void => undefined);
    await show({ onMove });
    const list = one('.soroe-browser');
    list.style.overflowY = 'auto';
    list.getBoundingClientRect = () => new DOMRect(0, 0, 300, 200);
    let top = 0;
    Object.defineProperties(list, {
      scrollTop: { get: () => top },
      scrollBy: { value: (by: ScrollToOptions) => (top = Math.min(90, top + (by.top ?? 0))) },
    });
    document.elementFromPoint = () => row(top < 90 ? 'n' : 'p');
    row('b').dispatchEvent(pointer('pointerdown', 0, 0));
    dispatchEvent(pointer('pointermove', 30, 199));
    await waitFor(() => row('p').className.includes('is-over'));
    dispatchEvent(pointer('pointerup', 30, 199));
    await flush(60);
    expect([idsIn(onMove), onMove.mock.calls[0]?.[1].id]).toEqual([[['b']], 'p']);
  });
  test('files from outside land in the folder they are over, or in this one', async () => {
    const onFiles = mock((_files: DroppedFile[], _to: FileItem | undefined): void => undefined);
    await show({ onFiles });
    const picture = new File(['x'], 'cat.png');
    const from = async (type: string, el: Element, types = ['Files']): Promise<boolean> => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(e, {
        dataTransfer: { types, files: [picture], items: [] },
        relatedTarget: null,
      });
      el.dispatchEvent(e);
      await flush(60);
      return e.defaultPrevented;
    };
    expect(await from('dragover', row('n'))).toBe(true);
    expect(one('.soroe-drop').textContent).toBe('Drop to upload here');
    await from('dragleave', one('.soroe-browser'));
    expect(all('.soroe-drop')).toEqual([]);
    await from('dragover', row('p'));
    expect(row('p').className).toContain('is-over');
    await from('drop', row('p'));
    await from('drop', row('n'));
    await waitFor(() => onFiles.mock.calls.length === 2);
    expect(onFiles.mock.calls.map(([files, to]) => [files[0]?.path, to?.id])).toEqual([
      ['cat.png', 'p'],
      ['cat.png', undefined],
    ]);
    // A text that is dragged is not for it
    expect([
      await from('dragover', row('n'), ['text/plain']),
      await from('drop', row('n'), ['text/plain']),
    ]).toEqual([false, false]);
  });
});

test('the focus goes to the next file when the one that had it is gone', async () => {
  await show();
  row('b').focus();
  await flush(60);
  await show({ items: FILES.filter(({ id }) => id !== 'b') });
  expect(document.activeElement).toBe(row('n'));
});

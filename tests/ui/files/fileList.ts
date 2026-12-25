/** A FileBrowser on the page, and what a person does with it. For the tests of it. */
import { afterEach, beforeEach, mock, spyOn } from 'bun:test';

import { useState } from '#jsx';
import { jsx } from '#preact';

import { FileBrowser, type FileBrowserProps, type FileItem } from '../../../packages/ui/jsx/index';
import { flush } from '../../dom';
import { all, clear, draw, one } from '../../stage';

type Props = FileBrowserProps<FileItem>;
export const FILES: readonly FileItem[] = [
  { id: 'n', name: 'Notes.md', size: 5400, modified: '2026-12-19' },
  { id: 'p', name: 'Photos', kind: 'folder', modified: '2026-12-20' },
  { id: 'b', name: 'Budget.xlsx', size: 84_200, modified: '2026-12-22' },
  { id: 's', name: 'Song.mp3', busy: true, progress: 0.4 },
];

/** Call it once in a test file, after `setupDom()`. */
export function setupFiles(): void {
  beforeEach(() => {
    // happy-dom has no popovers, and stops at `:modal`
    Object.assign(HTMLElement.prototype, { showPopover() {}, hidePopover() {} });
    spyOn(document, 'querySelector').mockReturnValue(null);
  });
  afterEach(clear);
}

/** An app that keeps what is chosen. */
function App(props: Props) {
  const [selected, setSelected] = useState<string[]>([...(props.selected ?? [])]);
  return jsx(FileBrowser<FileItem>, {
    ...props,
    selected,
    onSelect: (next: string[]) => {
      setSelected(next);
      props.onSelect?.(next);
    },
  });
}
/** Stands in for the app, and keeps the ids of the files it was called with. */
export const forFiles = () => mock((_files: FileItem[]): void => undefined);
export const forFile = () => mock((_file: FileItem): void => undefined);
export const forName = () => mock((_file: FileItem, _name: string): void => undefined);
export const idsIn = (called: { mock: { calls: [FileItem[], ...unknown[]][] } }): string[][] =>
  called.mock.calls.map(([some]) => some.map(({ id }) => id));
export const show = async (more: Partial<Props> = {}): Promise<void> => {
  draw<Props>(App, { label: 'My files', items: FILES, locale: 'en', ...more });
  await flush(60);
};
export const rows = (): HTMLElement[] => all('[data-file]');
export const order = (): string =>
  rows()
    .map((row) => row.dataset['file'])
    .join('');
export const row = (id: string): HTMLElement => one(`[data-file="${id}"]`);
export const chosen = (): string =>
  rows()
    .filter((el) => el.getAttribute('aria-selected') === 'true')
    .map((el) => el.dataset['file'])
    .join('');
export const key = async (
  el: Element,
  k: string,
  more: KeyboardEventInit = {},
): Promise<boolean> => {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more });
  el.dispatchEvent(e);
  await flush(60);
  return e.defaultPrevented;
};
export const pointer = (
  type: string,
  x: number,
  y: number,
  more: PointerEventInit = {},
): PointerEvent =>
  new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerType: 'mouse', ...more });
export const press = async (el: Element, more: MouseEventInit = {}, pointerType = 'mouse') => {
  el.dispatchEvent(pointer('pointerdown', 0, 0, { pointerType }));
  dispatchEvent(pointer('pointerup', 0, 0));
  await flush(5);
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, ...more }));
  await flush(60);
};

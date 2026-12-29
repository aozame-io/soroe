/** Light or dark before the script of the UI has run (src/build/managerHtml.ts). */
import { afterEach, expect, spyOn, test } from 'bun:test';

import { FIRST_PAINT } from '../../src/build/managerHtml';
import { setupDom } from '../dom';

setupDom();

const KEY = 'soroe:shownMode';
/** What the page starts with. */
function painted(osIsDark: boolean): string | undefined {
  const os = spyOn(globalThis, 'matchMedia').mockReturnValue({
    matches: osIsDark,
  } as MediaQueryList);
  // oxlint-disable-next-line no-eval -- ページに書き出す文そのものを動かす
  (0, eval)(FIRST_PAINT);
  os.mockRestore();
  return document.documentElement.dataset['soroeTheme'];
}

afterEach(() => {
  localStorage.removeItem(KEY);
  localStorage.removeItem('soroe:lightShade');
  delete document.documentElement.dataset['soroeTheme'];
  delete document.documentElement.dataset['soroeLight'];
});

test('the mode shown last, whatever the OS says', () => {
  localStorage.setItem(KEY, JSON.stringify('dark'));
  expect(painted(false)).toBe('dark');
  localStorage.setItem(KEY, JSON.stringify('light'));
  expect(painted(true)).toBe('light');
});

test('white where the user chose it, off-white otherwise', () => {
  const { dataset } = document.documentElement;
  painted(false);
  expect(dataset['soroeLight']).toBeUndefined();
  localStorage.setItem('soroe:lightShade', JSON.stringify('white'));
  painted(false);
  expect(dataset['soroeLight']).toBe('white');
});

test('on a first visit, and without a storage, that of the OS', () => {
  expect(painted(true)).toBe('dark');
  expect(painted(false)).toBe('light');
  const storage = spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(painted(true)).toBe('dark');
  storage.mockRestore();
});

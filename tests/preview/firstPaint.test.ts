/** Light or dark before the script of the UI has run (src/server/build/managerHtml.ts). */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { FIRST_PAINT } from '../../src/server/build/managerHtml';
import { setupDom } from '../support/dom';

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
  localStorage.removeItem('soroe:firstCanvas');
  document.documentElement.removeAttribute('style');
  history.replaceState(null, '', '/');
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

describe('the canvas as it was the last time', () => {
  const seen = (look: string): void => {
    localStorage.setItem(
      'soroe:firstCanvas',
      JSON.stringify({
        look,
        inset: { top: 40, right: 0, bottom: 270.5, left: 300 },
        colors: { '/story/a--b': 'rgb(255, 255, 255)' },
      }),
    );
  };
  const start = (address: string): { inset: string; ground: string } => {
    history.replaceState(null, '', address);
    document.documentElement.removeAttribute('style');
    painted(false);
    const { style } = document.documentElement;
    return {
      inset: style.getPropertyValue('--first-inset'),
      ground: style.getPropertyValue('--first-ground'),
    };
  };
  const inset = '40px 0px 270.5px 300px';

  test('its place, and the color of the entry in the address', () => {
    seen('light off-white');
    expect(start('/?path=/story/a--b')).toEqual({ inset, ground: 'rgb(255, 255, 255)' });
    expect(start('/?path=/story/c--d')).toEqual({ inset, ground: '' });
  });

  test('no color of another look, and nothing for a page without a canvas', () => {
    seen('dark off-white');
    expect(start('/?path=/story/a--b')).toEqual({ inset, ground: '' });
    expect(start('/?path=/settings/theme')).toEqual({ inset: '100% 0 0', ground: '' });
  });

  test('on a first visit, white for a story that fills the canvas, also at the bare address', () => {
    const { dataset } = document.documentElement;
    dataset['soroeFirst'] = '/story/page--default';
    dataset['soroeFull'] = 'other--one page--default';
    const white = { inset: '', ground: 'var(--soroe-surface)' };
    expect(start('/')).toEqual(white);
    expect(start('/?path=/story/other--one')).toEqual(white);
    expect(start('/?path=/story/page--other').ground).toBe('');
    dataset['soroeFirst'] = '/docs/intro--docs';
    expect(start('/').ground).toBe('var(--soroe-bg)');
    delete dataset['soroeFirst'];
    delete dataset['soroeFull'];
  });

  test('on a first visit, or with what someone else wrote, only the gray of a docs page is known', () => {
    const check = (): void => {
      expect(start('/?path=/story/a--b')).toEqual({ inset: '', ground: '' });
      const docs = { inset: '40px 0 0 300px', ground: 'var(--soroe-bg)' };
      expect(start('/?path=/docs/a--docs')).toEqual(docs);
    };
    check();
    localStorage.setItem('soroe:firstCanvas', '{"look":1}');
    check();
    localStorage.setItem('soroe:lightShade', JSON.stringify('white'));
    expect(start('/?path=/docs/a--docs').ground).toBe('');
  });
});

// Last: happy-dom's storage does not work again after the stand-in
test('on a first visit, and without a storage, that of the OS', () => {
  expect(painted(true)).toBe('dark');
  expect(painted(false)).toBe('light');
  const storage = spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(painted(true)).toBe('dark');
  storage.mockRestore();
});

/** A preview page that the browser gives no storage, as in an iframe with `sandbox="allow-scripts"`. */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import { iframeHtml, OPEN_CLOSED_PAGE } from '../../src/server/build/iframe';
import { openClosedPage } from '../../src/story/run/closedPage';
import { setupDom } from '../dom';

setupDom();

const refuse = (): never => {
  throw new DOMException('The document is sandboxed', 'SecurityError');
};
const closed = { configurable: true, get: refuse };

/** What the tests change, to put it back. */
const places = (): [object, string][] => [
  [globalThis, 'localStorage'],
  [globalThis, 'sessionStorage'],
  [globalThis, 'origin'],
  [document, 'cookie'],
  [Navigator.prototype, 'serviceWorker'],
  ...['length', 'getItem', 'setItem', 'removeItem', 'clear', 'key'].map(
    (name): [object, string] => [Storage.prototype, name],
  ),
];
let before: (() => void)[] = [];
const warn = spyOn(console, 'warn');

beforeEach(() => {
  before = places().map(([owner, name]) => {
    const own = Object.getOwnPropertyDescriptor(owner, name);
    return () => {
      if (own === undefined) Reflect.deleteProperty(owner, name);
      else Object.defineProperty(owner, name, own);
    };
  });
  warn.mockClear().mockImplementation(() => undefined);
});
afterEach(() => {
  before.forEach((putBack) => {
    putBack();
  });
});

function close(): void {
  Object.defineProperty(globalThis, 'localStorage', closed);
  Object.defineProperty(globalThis, 'sessionStorage', closed);
  Object.defineProperty(document, 'cookie', closed);
  Object.defineProperty(Navigator.prototype, 'serviceWorker', closed);
}

describe('a page without storage', () => {
  test('keeps what is saved while it is open, and says once that it will be gone', () => {
    close();
    openClosedPage();
    expect(localStorage.getItem('theme')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    localStorage.setItem('theme', 'dark');
    Reflect.set(localStorage, 'size', 12);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(Reflect.get(localStorage, 'size')).toBe('12');
    expect(Object.keys(localStorage)).toEqual(['theme', 'size']);
    expect([localStorage.length, localStorage.key(1), localStorage.key(2)]).toEqual([
      2,
      'size',
      null,
    ]);
    // The two are apart
    expect(sessionStorage).toHaveLength(0);
    localStorage.removeItem('theme');
    expect('theme' in localStorage).toBe(false);
    localStorage.clear();
    expect(localStorage).toHaveLength(0);
  });

  test('takes any key, also the names of its own methods', () => {
    close();
    openClosedPage();
    const keys = ['key', 'getItem', 'length', '__proto__', 'constructor', ''];
    keys.forEach((key) => {
      expect(localStorage.getItem(key)).toBeNull();
      localStorage.setItem(key, `<${key}>`);
    });
    expect(keys.map((key) => localStorage.getItem(key))).toEqual(keys.map((key) => `<${key}>`));
    expect(localStorage).toHaveLength(keys.length);
    expect(localStorage.key(0)).toBe('key');
  });

  test('is a Storage, whose prototype tests can spy on', () => {
    close();
    openClosedPage();
    expect(localStorage).toBeInstanceOf(Storage);
    const spy = spyOn(Storage.prototype, 'setItem');
    localStorage.setItem('a', '1');
    expect(spy).toHaveBeenCalledWith('a', '1');
    spy.mockRestore();
  });

  test('has no cookies and no service worker, and says so to code that asks', () => {
    close();
    openClosedPage();
    // oxlint-disable-next-line unicorn/no-document-cookie -- it is what is tested
    document.cookie = 'a=1';
    expect(document.cookie).toBe('');
    expect('serviceWorker' in navigator).toBe(false);
  });

  test('has no service worker where only its use is refused (an origin of its own)', () => {
    Object.defineProperty(Navigator.prototype, 'serviceWorker', {
      configurable: true,
      value: {},
    });
    Object.defineProperty(globalThis, 'origin', { configurable: true, value: 'null' });
    openClosedPage();
    expect('serviceWorker' in navigator).toBe(false);
  });
});

test('a page with its storage stays as it is', () => {
  Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, value: {} });
  const now = (): unknown[] =>
    places().map(([owner, name]) => Object.getOwnPropertyDescriptor(owner, name));
  const as = now();
  openClosedPage();
  expect(now()).toEqual(as);
});

test('iframe.html does it before every other script, and the text needs nothing around it', () => {
  const page = iframeHtml([], 'iframe.js', '<script>theirs</script>');
  const scripts = [...page.matchAll(/<script[^>]*>(?<code>[\s\S]*?)<\/script>/gu)].map(
    (m) => m.groups?.['code'],
  );
  expect(scripts.indexOf(OPEN_CLOSED_PAGE)).toBeLessThan(scripts.indexOf('theirs'));
  close();
  // oxlint-disable-next-line typescript/no-implied-eval, no-new-func -- as the page runs it
  Reflect.apply(new Function(OPEN_CLOSED_PAGE), undefined, []);
  expect(localStorage.getItem('a')).toBeNull();
});

/** A page inside the page: its attributes, its size, and what it says while the page is on its way. */
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';

import type { FrameProps } from '../../../packages/ui/jsx/index';
import { flush, ORIGIN, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
// happy-dom loads no page into an iframe, and says so on the console each time
beforeAll(() => {
  spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  mock.restore();
});
const ui = await import('../../../packages/ui/jsx/index');
const { sandboxOf, isOwnPage, isWeb, isThere, documentIn } =
  await import('../../../packages/ui/jsx/lib/frameParts');

afterEach(clear);

const show = (props: FrameProps): void => {
  draw(ui.Frame, props);
};

const frame = (): HTMLIFrameElement => one('iframe') as HTMLIFrameElement;
const box = (): HTMLElement => one('.soroe-frame');
const arrive = (): void => {
  frame().dispatchEvent(new Event('load'));
};
const SRC = 'https://inside.example/page';

describe('the sandbox of a frame', () => {
  test('an address runs as itself but cannot reach out of its frame; HTML may do nothing', () => {
    expect(sandboxOf(undefined, false, false)).toBe('allow-scripts allow-same-origin allow-forms');
    expect(sandboxOf(undefined, true, false)).toBe('');
  });
  test("a page of the app's own origin does not run as itself, or its sandbox would be none", () => {
    expect(sandboxOf(undefined, false, false, true)).toBe('allow-scripts allow-forms');
    expect(sandboxOf(['allow-same-origin'], false, false, true)).toBe('allow-same-origin');
    expect(sandboxOf(false, false, false, true)).toBeUndefined();
    expect(sandboxOf(undefined, true, false, true)).toBe('');
  });
  test("an address without a host is the app's own; one with a host is compared with where the app is", () => {
    expect(['/page', 'page.html', './a/b', '?tab=2', '#top', ' /page'].map(isOwnPage)).toEqual(
      Array.from({ length: 6 }, () => true),
    );
    expect([`${ORIGIN}/page`, `blob:${ORIGIN}/1-2`].map(isOwnPage)).toEqual([true, true]);
    expect(
      [SRC, '//inside.example/page', 'data:text/html,hi', 'about:blank', undefined].map(isOwnPage),
    ).toEqual([false, false, false, false, false]);
  });
  test('where there is no address to compare with, as on a server, only an address without a host is the own', () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, 'location');
    Object.defineProperty(globalThis, 'location', { value: undefined, configurable: true });
    try {
      expect(
        ['/page', 'a.html', `${ORIGIN}/page`, '//x.example/', 'HTTPS://x.example'].map(isOwnPage),
      ).toEqual([true, true, false, false, false]);
    } finally {
      if (real !== undefined) Object.defineProperty(globalThis, 'location', real);
    }
  });
  test('what the app lists is all there is, once each; `false` takes the sandbox away', () => {
    expect(sandboxOf(['allow-forms', 'allow-popups', 'allow-forms'], false, false)).toBe(
      'allow-forms allow-popups',
    );
    expect(sandboxOf([], false, true)).toBe('');
    expect(sandboxOf(false, true, true)).toBeUndefined();
  });
  test('HTML that is measured can be read by the page around it, but never together with scripts', () => {
    expect(sandboxOf(undefined, true, true)).toBe('allow-same-origin');
    expect(sandboxOf(['allow-popups'], true, true)).toBe('allow-popups allow-same-origin');
    expect(sandboxOf(['allow-scripts'], true, true)).toBe('allow-scripts');
    expect(sandboxOf(['allow-same-origin'], true, true)).toBe('allow-same-origin');
  });
});

describe('what the frame can find out', () => {
  test('an address on the web is one that a new tab can open', () => {
    expect([
      isWeb('https://a.example/'),
      isWeb('HTTP://a.example'),
      isWeb('//a.example/x'),
    ]).toEqual([true, true, true]);
    expect([
      isWeb('/local'),
      isWeb('about:blank'),
      isWeb('mailto:a@b.example'),
      isWeb(undefined),
    ]).toEqual([false, false, false, false]);
  });
  test('a document that may not be read is none', () => {
    const el = document.createElement('iframe');
    Object.defineProperty(el, 'contentDocument', {
      get: () => {
        throw new DOMException('no', 'SecurityError');
      },
    });
    expect(documentIn(el)).toBeUndefined();
    const empty = document.createElement('iframe');
    Object.defineProperty(empty, 'contentDocument', { value: null });
    expect(documentIn(empty)).toBeUndefined();
  });
  test('a page was there before anything listened when its document is done, or the browser has fetched it', () => {
    const at = (inside: unknown): HTMLIFrameElement => {
      const el = document.createElement('iframe');
      Object.defineProperty(el, 'contentDocument', { value: inside });
      return el;
    };
    expect(isThere(at({ readyState: 'complete', URL: `${ORIGIN}/page` }), '/page')).toBe(true);
    expect(isThere(at({ readyState: 'complete', URL: 'about:blank' }), SRC)).toBe(false);
    expect(isThere(at({ readyState: 'loading', URL: `${ORIGIN}/page` }), undefined)).toBe(false);
    const real = performance.getEntriesByName.bind(performance);
    performance.getEntriesByName = ((name: string) =>
      name === SRC ? [{}] : []) as typeof performance.getEntriesByName;
    try {
      expect(isThere(at(null), SRC)).toBe(true);
      expect(isThere(at(null), 'https://other.example/')).toBe(false);
      expect(isThere(at(null), 'http://[')).toBe(false);
    } finally {
      performance.getEntriesByName = real;
    }
  });
});

describe('the frame', () => {
  test('is an iframe with its title, loaded when it comes near, in a sandbox', () => {
    show({ title: 'Map', src: SRC, className: 'mine' });
    expect([
      frame().title,
      frame().getAttribute('src'),
      frame().getAttribute('loading'),
      frame().getAttribute('sandbox'),
    ]).toEqual(['Map', SRC, 'lazy', 'allow-scripts allow-same-origin allow-forms']);
    expect([frame().hasAttribute('allow'), frame().hasAttribute('referrerpolicy')]).toEqual([
      false,
      false,
    ]);
    expect(box().className).toBe('soroe-frame mine');
    expect(box().style.height).toBe('150px');
  });
  test('hands on what the page inside may use and what it is told about this page', () => {
    show({
      title: 'Video',
      src: SRC,
      loading: 'eager',
      sandbox: ['allow-scripts', 'allow-presentation'],
      allow: 'fullscreen',
      referrerPolicy: 'no-referrer',
      ratio: 2,
    });
    expect([
      frame().getAttribute('loading'),
      frame().getAttribute('sandbox'),
      frame().getAttribute('allow'),
      frame().getAttribute('referrerpolicy'),
    ]).toEqual(['eager', 'allow-scripts allow-presentation', 'fullscreen', 'no-referrer']);
    expect(box().getAttribute('style')).toContain('aspect-ratio: 2');
    clear();
    show({ title: 'Open', src: SRC, sandbox: false });
    expect(frame().hasAttribute('sandbox')).toBe(false);
  });
  test('HTML is a page of its own where nothing runs, and says nothing about loading', async () => {
    show({ title: 'Mail', html: '<p>Hi <script>alert(1)</script></p>' });
    expect([frame().getAttribute('srcdoc'), frame().getAttribute('sandbox')]).toEqual([
      '<p>Hi <script>alert(1)</script></p>',
      '',
    ]);
    expect(frame().hasAttribute('src')).toBe(false);
    await flush(60);
    expect([all('[role="status"]'), box().hasAttribute('aria-busy')]).toEqual([[], false]);
  });
  test('while the page is on its way it says so, and stops when the page has come', async () => {
    const onLoad = mock<() => void>(() => undefined);
    show({ title: 'Map', src: SRC, loading: 'eager', onLoad });
    await waitFor(() => all('[role="status"]').length === 1);
    expect(one('[role="status"]').textContent).toBe('Loading');
    expect(box().getAttribute('aria-busy')).toBe('true');
    arrive();
    await waitFor(() => all('[role="status"]').length === 0);
    expect(box().hasAttribute('aria-busy')).toBe(false);
    expect(onLoad).toHaveBeenCalledTimes(1);
  });
  test('a page that does not come in time is said, with a new try and a way out', async () => {
    const onError = mock<() => void>(() => undefined);
    const onRetry = mock<() => void>(() => undefined);
    show({ title: 'Map', src: SRC, loading: 'eager', timeout: 30, onError, onRetry });
    await waitFor(() => all('button').length === 1);
    expect(one('[role="status"]').textContent).toBe('This page did not load.');
    expect(one('button').textContent).toBe('Try again');
    const link = one('a') as HTMLAnchorElement;
    expect([link.textContent, link.getAttribute('href'), link.target]).toEqual([
      'Open in a new tab',
      SRC,
      '_blank',
    ]);
    expect(link.rel).toBe('noopener noreferrer');
    expect(onError).toHaveBeenCalledTimes(1);
    const before = frame();
    one('button').click();
    await waitFor(() => all('button').length === 0);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(frame()).not.toBe(before);
    expect(one('[role="status"]').textContent).toBe('Loading');
    arrive();
    await waitFor(() => all('[role="status"]').length === 0);
  });
  test('a page that comes after all is shown', async () => {
    show({ title: 'Map', src: SRC, loading: 'eager', timeout: 20, fallback: 'No map.' });
    await waitFor(() => all('button').length === 1);
    expect(one('[role="status"]').textContent).toBe('No map.');
    arrive();
    await waitFor(() => all('button').length === 0);
    expect(all('[role="status"]')).toEqual([]);
  });
  test('an address that a new tab cannot open has no link; `timeout: 0` waits for ever', async () => {
    show({ title: 'Local', src: '/page', loading: 'eager', timeout: 20 });
    await waitFor(() => all('button').length === 1);
    expect(all('a')).toEqual([]);
    clear();
    show({ title: 'Slow', src: SRC, loading: 'eager', timeout: 0 });
    await flush(80);
    expect(one('[role="status"]').textContent).toBe('Loading');
  });
  test('with a poster nothing is loaded before the press, which takes the focus on to the page', async () => {
    show({ title: 'the video', src: SRC, poster: true });
    expect(all('iframe')).toEqual([]);
    expect([one('button').textContent, one('button').getAttribute('type')]).toEqual([
      'Load the video',
      'button',
    ]);
    one('button').click();
    await waitFor(() => all('iframe').length === 1);
    expect([frame().getAttribute('src'), frame().getAttribute('loading')]).toEqual([SRC, 'eager']);
    await waitFor(() => document.activeElement === frame());
    expect(one('[role="status"]').textContent).toBe('Loading');
  });
  test('a poster for HTML shows it at once after the press', async () => {
    show({ title: 'the mail', html: '<p>Hi</p>', poster: 'A picture' });
    expect(one('.soroe-picture').textContent).toBe('A picture');
    one('button').click();
    await waitFor(() => all('iframe').length === 1);
    await flush(40);
    expect(all('[role="status"]')).toEqual([]);
  });
});

describe('the focus in a frame', () => {
  const leave = (): void => {
    globalThis.dispatchEvent(new FocusEvent('blur'));
  };
  test('a line shows the frame the Tab key went into, until the focus is back', async () => {
    show({ title: 'Inside', src: SRC, loading: 'eager' });
    await flush(80);
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    frame().focus();
    leave();
    await waitFor(() => frame().classList.contains('is-focused'));
    globalThis.dispatchEvent(new FocusEvent('focus'));
    await waitFor(() => !frame().classList.contains('is-focused'));
  });
  test('a click in the frame, or the focus going elsewhere, draws none', async () => {
    show({ title: 'Inside', src: SRC, loading: 'eager' });
    await flush(80);
    frame().focus();
    leave();
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    leave();
    frame().blur();
    globalThis.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    leave();
    await flush(40);
    expect(frame().className).toBe('');
  });
});

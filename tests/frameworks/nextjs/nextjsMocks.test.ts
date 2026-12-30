/**
 * The Next.js adapter in the browser (happy-dom + React): the renderer (server components,
 * `parameters.nextjs`) and every mocked `next/*` module.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import React, { type ReactNode } from 'react';

import {
  clearAsyncComponents,
  isAsyncComponent,
} from '../../../src/compile/frameworks/nextjs/asyncComponents';
import { jsx, jsxDEV, jsxs } from '../../../src/compile/frameworks/nextjs/jsxRuntime';
import type { ImageLoader } from '../../../src/compile/frameworks/nextjs/mocks/image';
// oxlint-disable-next-line import/no-namespace -- アダプターのレンダラーはモジュールの名前空間のまま使う（生成コードと同じ形）
import * as next from '../../../src/compile/frameworks/nextjs/renderer';
import type { Parameters, RenderResult, StoryContext } from '../../../src/shared/types';
import { fakeWindow, flush, setupDom } from '../../support/dom';

// Registered before setupDom's own afterAll, so it runs first: React finishes its scheduled work
// while the DOM globals are still there (else "window is not defined" from React's scheduler, seen
// once under load).
afterAll(async () => {
  await Bun.sleep(100);
});
// Scripts and font stylesheets are not fetched; they "load" at once. Links that the mocks leave to
// the browser (target="_blank", ⌘-click) do not navigate anywhere.
setupDom('', {
  disableJavaScriptFileLoading: true,
  handleDisabledFileLoadingAsSuccess: true,
  navigation: { disableMainFrameNavigation: true, disableChildPageNavigation: true },
});

const parent = fakeWindow();
beforeAll(() => {
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
});

/** Waits (up to 2 s) until `check` passes. */
async function until(check: () => boolean): Promise<void> {
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 待つのは 1 つずつ（ポーリング）
  for (let i = 0; i < 100 && !check(); i += 1) await flush();
  expect(check()).toBe(true);
}

/** A 1×1 GIF: an image happy-dom does not try to fetch. */
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const ctx = (el: HTMLElement, id: string, parameters: Parameters = {}): StoryContext =>
  ({ canvasElement: el, id, parameters }) as StoryContext;

/** Renders `fn` as story `id` with `parameters.nextjs = nextjs`, through the adapter's renderer. */
async function show(
  fn: () => RenderResult,
  nextjs: Record<string, unknown> = {},
  id = 'story--a',
): Promise<HTMLElement> {
  const el = document.createElement('div');
  document.body.append(el);
  await next.render(fn, el, ctx(el, id, { nextjs }));
  return el;
}

describe('next.js renderer', () => {
  test('async (server) components render once they resolve, also nested; errors reach the story', async () => {
    const calls: string[] = [];
    async function Async({ name }: { name: string }): Promise<ReactNode> {
      calls.push(name);
      await Bun.sleep(1);
      return React.createElement('b', null, `hi ${name}`);
    }
    const el = await show(() => next.defaultRender(Async, { name: 'server' }));
    expect(el.textContent).toBe('hi server');
    // Nested in the project's JSX (the plugin swaps in this runtime), cached per props
    const Outer = (): ReactNode =>
      jsx('div', {
        children: [jsx(Async, { name: 'nested' }, 'a'), jsx(Async, { name: 'nested' }, 'b')],
      });
    const nested = await show(() => React.createElement(Outer));
    expect(nested.textContent).toBe('hi nestedhi nested');
    expect(calls).toEqual(['server', 'nested']);
    await next.render(() => React.createElement(Outer), nested, ctx(nested, 'story--a'));
    expect(calls).toEqual(['server', 'nested']);
    clearAsyncComponents();
    await next.render(() => React.createElement(Outer), nested, ctx(nested, 'story--a'));
    expect(calls).toEqual(['server', 'nested', 'nested']);
    next.unmount(el);
    next.unmount(nested);
    expect(jsxs('i', { children: ['a', 'b'] })).toMatchObject({ type: 'i' });
    expect(jsxDEV(Async, { name: 'x' }, undefined, false, undefined, undefined)).toMatchObject({
      type: { displayName: 'Async' },
    });

    async function Failing(): Promise<ReactNode> {
      await Bun.sleep(1);
      throw new Error('server broke');
    }
    async function Rejecting(): Promise<ReactNode> {
      await Bun.sleep(1);
      // A server component may reject with anything.
      throw 'text' as unknown as Error;
    }
    const original = console.error;
    console.error = () => undefined;
    try {
      await expect(show(() => next.defaultRender(Failing, {}))).rejects.toThrow('server broke');
      await expect(show(() => next.defaultRender(Rejecting, {}))).rejects.toBe('text');
    } finally {
      console.error = original;
    }
    // Props are keyed by value; functions, elements and other objects by identity or type
    const f = (): null => null;
    const WithProps = async (props: Record<string, unknown>): Promise<ReactNode> => {
      calls.push(JSON.stringify(Object.keys(props)));
      await Bun.sleep(1);
      return 'ok';
    };
    const props = { fn: f, el: React.createElement('i', { key: 'k' }), n: 1 };
    await show(() => jsx(WithProps, props));
    await show(() => jsx(WithProps, { ...props, el: React.createElement('i', { key: 'k' }) }));
    expect(calls.filter((c) => c.startsWith('['))).toHaveLength(1);
    // A plain component goes to the React renderer.
    const Plain = (): ReactNode => 'plain';
    expect(next.defaultRender(Plain, {})).toMatchObject({ type: Plain });
    expect(next.sourceSnippet(Plain, {})).toBe('<Plain />');
    expect(isAsyncComponent(Plain)).toBe(false);
  });
});

describe('next/image', () => {
  test('a plain img with Next.js props', async () => {
    const { default: Image, getImageProps } =
      await import('../../../src/compile/frameworks/nextjs/mocks/image');
    const el = await show(() =>
      React.createElement(Image, { src: { src: PIXEL, width: 10, height: 20 }, alt: 'a' }),
    );
    const img = el.querySelector('img');
    expect(img?.getAttribute('src')).toBe(PIXEL);
    expect(img?.getAttribute('width')).toBe('10');
    expect(img?.getAttribute('loading')).toBe('lazy');
    expect(img?.getAttribute('alt')).toBe('a');
    // parameters.nextjs.image: default props for every <Image> of the story (its own props win)
    const withDefaults = await show(
      () => React.createElement(Image, { src: PIXEL, alt: 'd', width: 7 }),
      { image: { loading: 'eager', width: 3, height: 4 } },
      'story--image-defaults',
    );
    const shown = withDefaults.querySelector('img');
    expect([
      shown?.getAttribute('loading'),
      shown?.getAttribute('width'),
      shown?.getAttribute('height'),
    ]).toEqual(['eager', '7', '4']);
    const loader: ImageLoader = ({ src, width, quality }) =>
      `${src}?w=${String(width)}&q=${String(quality)}`;
    expect(
      getImageProps({
        src: '/b.png',
        alt: '',
        width: '30',
        height: 40,
        loader,
        quality: 50,
        priority: true,
      }).props,
    ).toMatchObject({ src: '/b.png?w=30&q=50', width: 30, height: 40, loading: 'eager' });
    expect(
      getImageProps({
        src: { default: { src: '/c.png' } },
        alt: '',
        fill: true,
        loader,
        unoptimized: true,
        style: { opacity: 0 },
      }).props,
    ).toMatchObject({ src: '/c.png', style: { position: 'absolute', opacity: 0 } });
    expect(
      getImageProps({
        src: '/d.png',
        alt: '',
        loader,
        overrideSrc: '/o.png',
        preload: true,
        loading: 'lazy',
      }).props,
    ).toMatchObject({ src: '/o.png', loading: 'eager' });
    expect(getImageProps({ src: '/e.png', alt: '', loading: 'eager' }).props.loading).toBe('eager');
  });
});

describe('next/script, next/head, next/dynamic', () => {
  test('scripts load once per src; head passes children; dynamic shows the loading fallback', async () => {
    const { default: Script } = await import('../../../src/compile/frameworks/nextjs/mocks/script');
    const { default: Head } = await import('../../../src/compile/frameworks/nextjs/mocks/head');
    const { default: dynamic } =
      await import('../../../src/compile/frameworks/nextjs/mocks/dynamic');
    const events: string[] = [];
    const scriptProps = {
      src: 'https://example.test/a.js',
      onLoad: () => events.push('load'),
      onReady: () => events.push('ready'),
      onError: () => events.push('error'),
    };
    await show(() => React.createElement(Script, scriptProps));
    await flush();
    const script = document.querySelector('script[src="https://example.test/a.js"]');
    script?.dispatchEvent(new Event('error'));
    await show(() => React.createElement(Script, scriptProps));
    await show(() => React.createElement(Script, { id: 'inline' }, 'window.inlineRan = true'));
    await show(() => React.createElement(Script, {}));
    expect(events).toEqual(['load', 'ready', 'error', 'ready']);
    expect(document.querySelector('script#inline')?.textContent).toBe('window.inlineRan = true');

    const head = await show(() =>
      React.createElement(Head, null, React.createElement('i', null, 'in head')),
    );
    expect(head.textContent).toBe('in head');

    const gate = Promise.withResolvers<{ default: () => ReactNode }>();
    const Lazy = dynamic(async () => gate.promise, { loading: () => 'loading…' });
    const el = await show(() => React.createElement(Lazy));
    expect(el.textContent).toBe('loading…');
    gate.resolve({ default: () => 'loaded' });
    // React holds a shown fallback for a moment (its Suspense throttle) before revealing.
    await until(() => el.textContent === 'loaded');
    const Bare = dynamic(async () => () => 'bare component');
    const bare = await show(() => React.createElement(Bare));
    await until(() => bare.textContent === 'bare component');
  });
});

describe('next/font', () => {
  test('google and local fonts: class names, CSS, the css2 URL', async () => {
    const font = await import('../../../src/compile/frameworks/nextjs/mocks/font');
    const options = { weight: '400', style: 'italic', variable: '--font-sans' };
    const css = '@font-face { font-family: Inter; font-display: optional; }';
    const inter = font.googleFont('Inter', options, { [font.sheetKey(options)]: css });
    expect(inter).toEqual({
      className: '__className_inter-italic-400',
      style: { fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 400, fontStyle: 'italic' },
      variable: '__variable_inter-italic-400',
    });
    const styles = (): string[] =>
      [
        ...document.querySelectorAll(
          'style[data-soroe-font^="Inter"], style[data-soroe-font^="inter"]',
        ),
      ].map((s) => s.textContent);
    expect(styles()).toHaveLength(2);
    expect(styles()[0]).toBe('@font-face { font-family: Inter; font-display: block; }');
    expect(styles()[1]).toContain('font-style:italic;font-weight:400}');
    expect(styles()[1]).toContain('.__variable_inter-italic-400{--font-sans:');
    // A call whose CSS was not bundled asks Google Fonts, once
    font.googleFont('Inter', { weight: '700' }, {});
    font.googleFont('Inter', { weight: '700' }, {});
    expect(document.querySelectorAll('link[href*="family=Inter"]')).toHaveLength(1);
    expect(font.sheetKey({ axes: ['opsz'] })).not.toBe(font.sheetKey({}));
    const mono = font.googleFont(
      'Roboto Mono',
      { weight: ['400', '700'], fallback: ['monospace'] },
      false,
    );
    expect(mono.style).toEqual({ fontFamily: "'Roboto Mono', monospace" });
    expect(font.googleFontsUrl('Roboto Mono', { weight: ['400', '700'], style: ['italic'] })).toBe(
      'https://fonts.googleapis.com/css2?family=Roboto+Mono:ital,wght@0,400;1,400;0,700;1,700&display=swap',
    );
    expect(font.googleFontsUrl('A', { weight: ['400', 'variable'] })).toContain(':wght@400&');
    expect(font.googleFontsUrl('A', { style: 'italic', display: 'block' })).toBe(
      'https://fonts.googleapis.com/css2?family=A:ital@0;1&display=block',
    );
    expect(font.googleFontsUrl('A', {})).toBe(
      'https://fonts.googleapis.com/css2?family=A&display=swap',
    );

    const local = font.localFont(
      {
        src: [
          { path: './a.woff2', weight: '700' },
          { path: './b.woff2', style: 'italic' },
        ],
        weight: '400',
        style: 'normal',
      },
      { './a.woff2': '/assets/a.woff2' },
    );
    expect(local.className).toMatch(/^__className_local_font_\d+-normal-400$/u);
    const all = [...document.querySelectorAll('style[data-soroe-font]')]
      .map((s) => s.textContent)
      .join('\n');
    expect(all).toContain('src:url("/assets/a.woff2")');
    expect(all).toContain('font-weight:700');
    expect(all).toContain('src:url("./b.woff2")');
    expect(all).toContain('font-style:italic');
    const single = font.localFont(
      { src: './c.woff2', display: 'optional', fallback: ['serif'] },
      {},
    );
    expect(single.style.fontFamily).toEndWith(', serif');
  });
});

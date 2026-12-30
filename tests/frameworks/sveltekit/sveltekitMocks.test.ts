/**
 * The SvelteKit adapter in the browser (happy-dom + Svelte): the `$app/*` mocks and the framework's
 * `beforeEach`, which follow Storybook 11's `@storybook/sveltekit` (mocks set in `beforeEach`).
 */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は svelte の差し替えの後に import する）
import type * as Nav from '../../../src/compile/frameworks/sveltekit/mocks/navigation';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as State from '../../../src/compile/frameworks/sveltekit/mocks/state.svelte';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as Preview from '../../../src/compile/frameworks/sveltekit/preview';
// oxlint-disable-next-line import/no-namespace -- 型だけ（同上）
import type * as KitRenderer from '../../../src/compile/frameworks/sveltekit/renderer';
import type { Parameters, StoryContext } from '../../../src/shared/types';
import { isMockFunction, restoreAllMocks } from '../../../src/story/testing/spy';
import { fakeWindow, flush, setupDom } from '../../support/dom';
import { useSvelteClient } from '../../support/svelteClient';

setupDom('', { navigation: { disableMainFrameNavigation: true } });

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

let kit: typeof KitRenderer;
let preview: typeof Preview;
let state: typeof State;
let nav: typeof Nav;

beforeAll(async () => {
  await useSvelteClient();
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
  kit = await import('../../../src/compile/frameworks/sveltekit/renderer');
  preview = await import('../../../src/compile/frameworks/sveltekit/preview');
  state = await import('../../../src/compile/frameworks/sveltekit/mocks/state.svelte');
  nav = await import('../../../src/compile/frameworks/sveltekit/mocks/navigation');
});

/** Runs the framework's `beforeEach` for a story, as the preview does before the project's own. */
function enter(
  parameters: Parameters = {},
  viewMode: 'story' | 'docs' = 'story',
): { canvas: HTMLElement; cleanup: () => void } {
  // The preview restores every spy before the story (parameters.test.restoreMocks), as Storybook
  restoreAllMocks();
  const canvas = document.createElement('div');
  document.body.append(canvas);
  const cleanup = preview.beforeEach({
    id: 'kit--story',
    parameters,
    canvasElement: canvas,
    viewMode,
  });
  return { canvas, cleanup };
}

/** A hand-written Svelte 5 component: writes `text()` before its anchor. */
const textOf =
  (text: () => string) =>
  (anchor: Node): void => {
    anchor.parentNode?.insertBefore(document.createTextNode(text()), anchor);
  };

async function show(el: HTMLElement, id: string, text: () => string): Promise<void> {
  const ctx = { canvasElement: el, id, parameters: {} } as unknown as StoryContext;
  await kit.render(() => kit.defaultRender(textOf(text), {}), el, ctx);
}

describe('framework beforeEach', () => {
  test('resets $app/state to Storybook defaults before every story', async () => {
    const first = enter();
    state.page.url = new URL('/blog/hello', location.origin);
    state.page.params = { slug: 'hello' };
    state.page.data['user'] = 'ann';
    state.navigating.type = 'link';
    state.updated.current = true;
    await show(first.canvas, 'kit--one', () => state.page.url.pathname);
    expect(first.canvas.textContent).toBe('/blog/hello');
    expect(await state.updated.check()).toBe(true);
    first.cleanup();
    kit.unmount(first.canvas);

    const second = enter();
    expect(state.page).toMatchObject({
      params: {},
      route: { id: null },
      status: -1,
      error: null,
      data: {},
      form: null,
      state: {},
    });
    expect(state.page.url.href).toBe(new URL(location.origin).href);
    expect({ ...state.navigating }).toEqual({
      from: null,
      to: null,
      type: null,
      willUnload: null,
      delta: null,
      complete: null,
    });
    expect(state.updated.current).toBe(false);
    second.cleanup();
  });

  test('parameters.sveltekit / sveltekit_experimental fail like Storybook 11', () => {
    ['sveltekit', 'sveltekit_experimental'].forEach((key) => {
      expect(() => enter({ [key]: { page: {} } })).toThrow(`parameters.${key} was removed`);
    });
  });

  test('link clicks go to the `link` spy; new windows, downloads and modifiers are left alone', () => {
    const { canvas, cleanup } = enter();
    canvas.innerHTML = `
      <a id="in" href="/settings">in</a>
      <a id="blank" href="/x" target="_blank">blank</a>
      <a id="dl" href="/f" download>dl</a>
      <a id="none">no href</a>`;
    nav.link.mockClear();
    const click = (id: string, init: MouseEventInit = {}): boolean => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      canvas.querySelector(`#${id}`)?.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(click('in')).toBe(true);
    expect(click('blank')).toBe(false);
    expect(click('dl')).toBe(false);
    expect(click('none')).toBe(false);
    expect(click('in', { ctrlKey: true })).toBe(false);
    expect(click('in', { button: 1 })).toBe(false);
    expect(nav.link.mock.calls.map(([href]) => href)).toEqual(['/settings']);
    expect(actions()).toContain('$app/navigation::link');
    cleanup();
    expect(click('in')).toBe(false);
  });

  test('on a docs page only the clicks inside the story are taken', () => {
    const { canvas, cleanup } = enter({}, 'docs');
    const outside = document.createElement('a');
    outside.href = '/docs-link';
    document.body.append(outside);
    canvas.innerHTML = '<a href="/story-link">s</a>';
    nav.link.mockClear();
    outside.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    canvas
      .querySelector('a')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(nav.link.mock.calls.map(([href]) => href)).toEqual(['/story-link']);
    cleanup();
  });
});

describe('$app/navigation', () => {
  test('every export is a spy; the named ones show up as actions', async () => {
    const { cleanup } = enter();
    await nav.goto('/a', { replaceState: true });
    await nav.invalidate('app:data');
    await nav.invalidateAll();
    await nav.refreshAll();
    expect(await nav.preloadData('/b')).toEqual({ type: 'loaded', status: 200, data: {} });
    await nav.preloadCode('/c');
    nav.pushState('/e', {});
    nav.replaceState('/f', {});
    nav.disableScrollHandling();
    nav.beforeNavigate(() => undefined);
    nav.onNavigate(() => undefined);
    nav.snapshot({ capture: () => 1, restore: () => undefined });
    expect(nav.goto.mock.calls[0]).toEqual(['/a', { replaceState: true }]);
    ['goto', 'preloadCode', 'replaceState', 'disableScrollHandling'].forEach((name) => {
      expect(actions()).toContain(`$app/navigation::${name}`);
    });
    expect(isMockFunction(nav.beforeNavigate)).toBe(true);
    // A story's own implementation is still reported
    nav.goto.mockImplementation(() => Promise.reject(new Error('blocked')));
    await expect(nav.goto('/z')).rejects.toThrow('blocked');
    expect(actions().filter((a) => a === '$app/navigation::goto')).toHaveLength(2);
    cleanup();
  });

  test('afterNavigate calls back once on mount, with what setAfterNavigate set', async () => {
    const seen: unknown[] = [];
    const { canvas, cleanup } = enter();
    nav.setAfterNavigate({ type: 'link', from: { url: new URL('http://localhost/search') } });
    const component = (anchor: Node): void => {
      nav.afterNavigate((n) => {
        seen.push([n.type, n.from?.url.pathname, n.shallow]);
      });
      anchor.parentNode?.insertBefore(document.createTextNode('x'), anchor);
    };
    const ctx = {
      canvasElement: canvas,
      id: 'kit--nav',
      parameters: {},
    } as unknown as StoryContext;
    await kit.render(() => kit.defaultRender(component, {}), canvas, ctx);
    await flush();
    expect(seen).toEqual([['link', '/search', false]]);
    kit.unmount(canvas);
    cleanup();
    // reset by the next story's beforeEach
    const next = enter();
    await kit.render(() => kit.defaultRender(component, {}), next.canvas, ctx);
    await flush();
    expect(seen.at(-1)).toEqual(['enter', undefined, false]);
    kit.unmount(next.canvas);
    next.cleanup();
  });
});

describe('$app/stores', () => {
  test('follows $app/state', async () => {
    const stores = await import('../../../src/compile/frameworks/sveltekit/mocks/stores.svelte');
    const { cleanup } = enter();
    const seen: unknown[] = [];
    const { page, navigating, updated } = stores.getStores();
    const stop = [
      page.subscribe((p) => {
        seen.push(p.url.pathname);
      }),
      navigating.subscribe((n) => {
        seen.push(n?.type ?? null);
      }),
      updated.subscribe((u) => {
        seen.push(u);
      }),
    ];
    state.page.url = new URL('/x', location.origin);
    state.navigating.type = 'goto';
    await flush();
    expect(seen).toContain('/x');
    expect(seen).toContain('goto');
    expect(await updated.check()).toBe(false);
    stop.forEach((unsubscribe) => {
      unsubscribe();
    });
    cleanup();
  });
});

describe('$app/paths, $app/environment', () => {
  test('paths resolve route params; version is empty as in Storybook', async () => {
    const paths = await import('../../../src/compile/frameworks/sveltekit/mocks/paths');
    const env = await import('../../../src/compile/frameworks/sveltekit/mocks/environment');
    expect(paths.resolve('/blog/[slug]/[...rest]/[id=integer]', { slug: 'hi', rest: 'a/b' })).toBe(
      '/blog/hi/a/b/',
    );
    expect(paths.resolve('/plain')).toBe('/plain');
    expect(paths.resolveRoute('/u/[id]', { id: '7' })).toBe('/u/7');
    expect(paths.resolveRoute('/u')).toBe('/u');
    expect(await paths.match('/u/7')).toBeNull();
    expect(paths.asset('/favicon.png')).toBe('/favicon.png');
    expect([paths.base, paths.assets]).toEqual(['', '']);
    const manifest = await import('../../../src/compile/frameworks/sveltekit/mocks/manifest');
    expect(manifest).toMatchObject({ assets: [], immutable: [], prerendered: [], routes: [] });
    expect(env).toMatchObject({ browser: true, dev: true, building: false, version: '' });
  });
});

/** The SvelteKit adapter in the browser (happy-dom + Svelte): the renderer and the `$app/*` mocks. */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は svelte の差し替えの後に import する）
import type * as KitRenderer from '../src/frameworks/sveltekit/renderer';
import type { Parameters, StoryContext } from '../src/types';
import { fakeWindow, flush, setupDom } from './dom';
import { useSvelteClient } from './svelteClient';

setupDom('', { navigation: { disableMainFrameNavigation: true } });

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

let kit: typeof KitRenderer;

beforeAll(async () => {
  await useSvelteClient();
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
  kit = await import('../src/frameworks/sveltekit/renderer');
});

/** A hand-written Svelte 5 component: writes `text()` before its anchor. */
const textOf =
  (text: () => string) =>
  (anchor: Node): void => {
    anchor.parentNode?.insertBefore(document.createTextNode(text()), anchor);
  };

async function show(
  sveltekit: Record<string, unknown>,
  id: string,
  text: () => string = () => '',
): Promise<HTMLElement> {
  const el = document.createElement('div');
  document.body.append(el);
  const parameters: Parameters = { sveltekit };
  const ctx = { canvasElement: el, id, parameters } as unknown as StoryContext;
  await kit.render(() => kit.defaultRender?.(textOf(text), {}), el, ctx);
  return el;
}

describe('$app/state and $app/stores', () => {
  test('follow parameters.sveltekit of the story being rendered', async () => {
    const state = await import('../src/frameworks/sveltekit/mocks/state.svelte');
    const stores = await import('../src/frameworks/sveltekit/mocks/stores');
    const el = await show(
      {
        page: {
          url: '/blog/hello?x=1',
          params: { slug: 'hello', n: 1 },
          route: { id: '/blog/[slug]' },
          status: 404,
          error: { message: 'gone' },
          data: { title: 'T' },
          form: { ok: true },
          state: { modal: true },
        },
        navigating: { from: { url: '/a' } },
        updated: true,
      },
      'kit--one',
      () => state.page.url.pathname,
    );
    expect(el.textContent).toBe('/blog/hello');
    expect(state.page).toMatchObject({
      params: { slug: 'hello', n: '1' },
      route: { id: '/blog/[slug]' },
      status: 404,
      error: { message: 'gone' },
      data: { title: 'T' },
      form: { ok: true },
      state: { modal: true },
    });
    expect(state.navigating.current).toEqual({ from: { url: '/a' }, to: null, type: 'link' });
    expect(state.updated.current).toBe(true);
    expect(await state.updated.check()).toBe(false);

    const seen: unknown[] = [];
    const { page, navigating, updated } = stores.getStores();
    const stop = [
      page.subscribe((p) => {
        seen.push(p.url.pathname);
      }),
      navigating.subscribe((n) => {
        seen.push(n?.type);
      }),
      updated.subscribe((u) => {
        seen.push(u);
      }),
      stores.version.subscribe((v) => {
        seen.push(v);
      }),
    ];
    expect(seen).toEqual(['/blog/hello', 'link', true, 'catalog']);
    expect(await updated.check()).toBe(false);

    // The next story has no parameters: everything is back to the defaults.
    await show({ page: { error: 'not an object' } }, 'kit--two');
    expect(state.page).toMatchObject({ status: 200, error: null, form: null, route: { id: null } });
    expect(state.page.url.href).toBe('http://localhost/');
    expect(state.navigating.current).toBeNull();
    expect(seen.slice(4)).toEqual(['/', undefined, false]);
    for (const unsubscribe of stop) unsubscribe();
    kit.unmount(document.body);
  });
});

describe('$app/navigation, $app/paths, $app/environment', () => {
  test('navigation calls are spies; paths resolve route params', async () => {
    const nav = await import('../src/frameworks/sveltekit/mocks/navigation');
    const paths = await import('../src/frameworks/sveltekit/mocks/paths');
    const env = await import('../src/frameworks/sveltekit/mocks/environment');
    await nav.goto('/a', { replaceState: true });
    await nav.invalidate('app:data');
    await nav.invalidateAll();
    await nav.refreshAll();
    expect(await nav.preloadData('/b')).toEqual({ type: 'loaded', status: 200, data: {} });
    await nav.preloadCode('/c', '/d');
    nav.pushState('/e', {});
    nav.replaceState('/f', {});
    // Lifecycle hooks never fire in the catalog; calling them is harmless.
    for (const hook of [nav.beforeNavigate, nav.afterNavigate, nav.onNavigate])
      hook(() => undefined);
    nav.disableScrollHandling();
    expect(nav.goto.mock.calls).toEqual([['/a', { replaceState: true }]]);
    expect(actions()).toContain('sveltekit.preloadCode');

    expect(paths.resolve('/blog/[slug]/[...rest]/[id=integer]', { slug: 'hi', rest: 'a/b' })).toBe(
      '/blog/hi/a/b/',
    );
    expect(paths.resolve('/plain')).toBe('/plain');
    expect(paths.resolveRoute('/u/[id]', { id: '7' })).toBe('/u/7');
    expect(paths.resolveRoute('/u')).toBe('/u');
    expect(paths.asset('/favicon.png')).toBe('/favicon.png');
    expect([paths.base, paths.assets]).toEqual(['', '']);
    expect(env).toMatchObject({ browser: true, dev: true, building: false, version: 'catalog' });
  });
});

describe('$app/forms', () => {
  test('use:enhance logs the submit and calls back with parameters.sveltekit.formResult', async () => {
    const forms = await import('../src/frameworks/sveltekit/mocks/forms');
    await show(
      { formResult: { type: 'failure', status: 400, data: { reason: 'x' } } },
      'kit--form',
    );
    const form = document.createElement('form');
    form.action = '/login?/signin';
    form.innerHTML = '<input name="user" value="ann"><input type="file" name="avatar">';
    document.body.append(form);
    const results: unknown[] = [];
    const enhanced = forms.enhance(form, ({ formData }) => {
      results.push(formData.get('user'));
      return async ({ result, update }) => {
        results.push(result);
        await update();
      };
    });
    const submit = async (): Promise<void> => {
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      await flush();
    };
    await submit();
    expect(results).toEqual(['ann', { type: 'failure', status: 400, data: { reason: 'x' } }]);
    enhanced.destroy();

    // Cancelled submits are not logged; without a callback the default result is used.
    const cancelling = forms.enhance(form, ({ cancel }) => {
      cancel();
      return undefined;
    });
    await submit();
    cancelling.destroy();
    await show({}, 'kit--form2');
    form.action = '/login';
    const bare = forms.enhance(form);
    await submit();
    bare.destroy();
    expect(actions().filter((a) => a === 'sveltekit.enhance')).toHaveLength(2);

    await forms.applyAction({ type: 'success' });
    expect(forms.deserialize('{"type":"redirect","location":"/"}')).toEqual({
      type: 'redirect',
      location: '/',
    });
  });
});

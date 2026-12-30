/** The react-i18next addon: the story gets the project's i18next instance and follows `globals.locale`. */
import { describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import type { Decorator, HookContext, StoryContext } from '../../src/shared/types';
import { flush, setupDom } from '../support/dom';

setupDom();

const { act, createElement: el } = await import('react');
const { createRoot } = await import('react-dom/client');
const { default: i18next } = await import('i18next');
const { useTranslation } = await import('react-i18next');
const addon = await import('../../src/ui/addons/reactI18next/index');
const { runEffects, withHooks } = await import('../../src/story/run/previewHooks');

const i18n = i18next.createInstance();
await i18n.init({
  lng: 'en',
  resources: { en: { translation: { hi: 'Hello' } }, ja: { translation: { hi: 'こんにちは' } } },
  react: { useSuspense: false },
});

function Greeting(): ReactNode {
  const { t } = useTranslation();
  return t('hi');
}

const decorators = addon.default().decorators ?? [];

/** Runs the addon's decorators (i18n's, then react-i18next's) around `Greeting`, as the renderer would. */
function storyWith(context: StoryContext): ReactNode {
  const chain = decorators.reduce<() => unknown>(
    (inner, decorator: Decorator, i) => () =>
      withHooks(`d${String(i)}`, context, () => decorator(inner, context)),
    () => el(Greeting),
  );
  return chain() as ReactNode;
}

describe('react-i18next addon', () => {
  test('the story renders in the I18nextProvider and switches language with globals.locale', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.createElement('div');
    const root = createRoot(host);
    const render = async (locale: string): Promise<void> => {
      const context = {
        id: 'a--b',
        globals: { locale },
        parameters: { i18n },
      } as unknown as StoryContext;
      await act(async () => {
        root.render(storyWith(context));
        await flush(5);
      });
      await act(async () => {
        runEffects();
        await flush(20);
      });
    };
    await render('en');
    expect(host.textContent).toBe('Hello');
    expect(document.documentElement.lang).toBe('en');
    await render('ja');
    expect(i18n.language).toBe('ja');
    expect(host.textContent).toBe('こんにちは');
    await act(async () => {
      root.unmount();
    });
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });

  test('the language is set before a story renders, not on docs pages', async () => {
    const [load] = (addon.default().loaders ?? []).slice(-1);
    if (load === undefined) throw new Error('no loader');
    const context = (locale: unknown, viewMode = 'story') =>
      ({ globals: { locale }, parameters: { i18n }, viewMode }) as unknown as HookContext;
    await load(context('en'));
    expect(i18n.language).toBe('en');
    await load(context('ja', 'docs'));
    await load(context(''));
    await load({ ...context('ja'), parameters: {} });
    expect(i18n.language).toBe('en');
    await load(context('ja'));
    expect(i18n.language).toBe('ja');
  });

  test('on a docs page each story has its own language, without effects', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    const before = i18n.language;
    const lang = document.documentElement.getAttribute('lang');
    const show = async (id: string, locale: string) => {
      const canvasElement = document.createElement('div');
      const root = createRoot(canvasElement);
      const context = {
        id,
        viewMode: 'docs',
        canvasElement,
        globals: { locale },
        parameters: { i18n },
      } as unknown as StoryContext;
      await act(async () => {
        root.render(storyWith(context));
        await flush(5);
      });
      return { canvasElement, root };
    };
    const ja = await show('docs--ja', 'ja');
    const en = await show('docs--en', 'en');
    const shown = [ja, en].map(({ canvasElement: c }) => [c.textContent, c.lang, c.dir]);
    expect(shown).toEqual([
      ['こんにちは', 'ja', 'ltr'],
      ['Hello', 'en', 'ltr'],
    ]);
    expect(i18n.language).toBe(before);
    expect(document.documentElement.getAttribute('lang')).toBe(lang);
    await act(async () => {
      ja.root.unmount();
      en.root.unmount();
    });
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });

  test('without parameters.i18n it says how to set it up and still renders', () => {
    const errors: unknown[] = [];
    const { error } = console;
    console.error = (...args: unknown[]) => {
      errors.push(args[0]);
    };
    const context = { id: 'c--d', globals: {}, parameters: {} } as unknown as StoryContext;
    expect(storyWith(context)).toBeTruthy();
    runEffects();
    console.error = error;
    expect(String(errors[0])).toContain("The 'i18n' parameter is missing");
  });

  test('the manager entry registers the Locale menu', async () => {
    const { visibleTools } = await import('../../src/ui/manager/registry');
    const { loadAddons } = await import('../../src/ui/manager/storybookApi');
    await import('../../src/ui/addons/reactI18next/manager');
    loadAddons({} as never);
    const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as never;
    expect(visibleTools(ctx, 'start').some((t) => t.id === 'soroe/i18n/tool')).toBe(true);
  });
});

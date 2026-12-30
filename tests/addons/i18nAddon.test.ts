/** The i18n addon in a browser-like page: the Locale tool and `<html lang dir>`. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import { UPDATE_GLOBALS } from '../../src/coreEvents';
import type { API } from '../../src/manager';
import type { StoryContext } from '../../src/shared/types';
import { LOCALE_CHANGED } from '../../src/ui/addons/i18n/index';
import { visibleTools, type ManagerContext, type ToolSpec } from '../../src/ui/manager/registry';
import { loadAddons } from '../../src/ui/manager/storybookApi';
import { openList, pick } from '../support/dom';

beforeAll(() => {
  GlobalRegistrator.register({ url: 'http://localhost:6006/' });
});
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

test("LOCALE_CHANGED keeps storybook-i18n's event name", () => {
  expect(LOCALE_CHANGED).toBe('LOCALE_CHANGED');
});

describe('manager: Locale tool', () => {
  let globals: Record<string, unknown> = {};
  let storyGlobals: Record<string, unknown> = {};
  let globalTypes: Record<string, unknown> = {};
  let i18n: unknown = { locales: { en: 'English', ar: 'العربية' }, defaultLocale: 'en' };
  const api = {
    getGlobals: () => globals,
    getStoryGlobals: () => storyGlobals,
    getUserGlobals: () => globals,
    getGlobalTypes: () => globalTypes,
    getCurrentParameter: (key: string) => (key === 'i18n' ? i18n : undefined),
    updateGlobals: (g: Record<string, unknown>) => {
      globals = { ...globals, ...g };
    },
    emit: (event: string, ...args: unknown[]) => {
      emitted.push([event, ...args]);
    },
  } as unknown as API;
  const emitted: unknown[][] = [];

  beforeAll(async () => {
    await import('../../src/ui/addons/i18n/manager');
    loadAddons(api);
  });

  const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
  const render = (): ReturnType<ToolSpec['render']> =>
    visibleTools(ctx, 'start')
      .find((t) => t.id === 'soroe/i18n/tool')
      ?.render(ctx) ?? null;
  const select = (): HTMLButtonElement => {
    const el = render();
    const found = el instanceof HTMLElement ? el : null;
    if (!(found instanceof HTMLButtonElement)) throw new Error('no select');
    return found;
  };

  test('lists the locales, starts on the default and updates globals.locale', () => {
    const s = select();
    // Only an icon; the name says the value
    expect(s.textContent).toBe('');
    expect(s.getAttribute('aria-label')).toBe('Locale: English');
    expect(openList(s).map((o) => o.textContent)).toEqual(['English', 'العربية']);
    s.click();
    expect(s.disabled).toBe(false);
    pick(s, 'ar');
    s.remove();
    expect(globals['locale']).toBe('ar');
    expect(emitted).toEqual([[LOCALE_CHANGED, 'ar']]);
    expect(select().getAttribute('aria-label')).toBe('Locale: العربية');
  });

  test('a story that fixes the locale locks the menu', () => {
    storyGlobals = { locale: 'ar' };
    expect(select().disabled).toBe(true);
    expect(select().getAttribute('aria-label')).toStartWith('Locale (fixed by the story)');
    storyGlobals = {};
  });

  test('a docs page has no story to ask: the locales of the project', async () => {
    const { state } = await import('../../src/ui/manager/state');
    const own = i18n;
    i18n = undefined;
    state.locales = { en: 'English', ja: '日本語' };
    expect(openList(select()).map((option) => option.textContent)).toEqual(['English', '日本語']);
    state.locales = {};
    i18n = own;
  });

  test('no menu without locales, or when the project has its own locale global', () => {
    i18n = undefined;
    expect(render()).toBeNull();
    i18n = { locales: ['en'] };
    globalTypes = { locale: { toolbar: { items: ['en'] } } };
    expect(render()).toBeNull();
  });
});

test('preview: the decorator mirrors globals.locale onto <html lang dir>', async () => {
  const { default: addon } = await import('../../src/ui/addons/i18n/preview');
  const decorator = addon.decorators?.[0];
  if (decorator === undefined) throw new Error('no decorator');
  const { runEffects, withHooks } = await import('../../src/story/run/previewHooks');
  const { on } = await import('../../src/story/run/hub');
  const updates: unknown[] = [];
  on(UPDATE_GLOBALS, (payload: never) => {
    updates.push(payload);
  });
  let n = 0;
  const run = (globals: Record<string, unknown>, parameters: Record<string, unknown> = {}) => {
    n += 1;
    const context = { id: `s--${String(n)}`, globals, parameters } as unknown as StoryContext;
    const result: unknown = withHooks('d', context, () =>
      Reflect.apply(decorator, undefined, [() => 'story', context]),
    );
    runEffects();
    return result;
  };
  const root = document.documentElement;
  expect(run({ locale: 'ar' })).toBe('story');
  expect([root.lang, root.dir]).toEqual(['ar', 'rtl']);
  run({}, { i18n: { defaultLocale: 'ja' } });
  expect([root.lang, root.dir]).toEqual(['ja', 'ltr']);
  run({ locale: 'en' }, { i18n: { dir: 'rtl' } });
  expect(root.dir).toBe('rtl');
  run({ locale: '' });
  expect(root.hasAttribute('dir')).toBe(false);
  // storybook-i18n's `parameters.locale` switches the catalog's locale when the story is shown.
  expect(updates).toEqual([]);
  run({ locale: 'en' }, { locale: 'fr' });
  expect(updates).toEqual([{ globals: { locale: 'fr' } }]);
});

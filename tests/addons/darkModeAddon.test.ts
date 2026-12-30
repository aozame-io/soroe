/** The dark mode addon: the toolbar toggle, saved choice, story parameters, and the canvas side. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import { STORY_RENDERED } from '../../src/coreEvents';
import type { API } from '../../src/manager';
import type { StoryContext } from '../../src/shared/types';
import {
  DARK_MODE_EVENT_NAME,
  FOLLOWS_EVENT,
  readStore,
  STORAGE_KEY,
  writeStore,
} from '../../src/ui/addons/darkMode/shared';
import {
  dispatchEvent,
  getConfig,
  listen,
  visibleTools,
  type ManagerContext,
} from '../../src/ui/manager/registry';
import { docsColors } from '../../src/ui/manager/settings/uiMode';
import { loadAddons } from '../../src/ui/manager/storybookApi';

let osDark = false;
const osListeners: ((e: { matches: boolean }) => void)[] = [];

beforeAll(() => {
  GlobalRegistrator.register({ url: 'http://localhost:6006/' });
  globalThis.matchMedia = ((query: string) => ({
    get matches() {
      return osDark;
    },
    media: query,
    addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => {
      osListeners.push(fn);
    },
  })) as unknown as typeof matchMedia;
});
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const os = (dark: boolean): void => {
  osDark = dark;
  osListeners.forEach((fn) => {
    fn({ matches: dark });
  });
};

describe('manager', () => {
  let param: unknown = {};
  const sent: unknown[] = [];
  const api = {
    getCurrentParameter: (key: string) => (key === 'darkMode' ? param : undefined),
    emit: (event: string, ...args: unknown[]) => {
      if (event === DARK_MODE_EVENT_NAME) sent.push(args[0]);
      dispatchEvent(event, args);
    },
    on: (event: string, fn: (...a: never[]) => void) => listen(event, fn),
    refresh: () => undefined,
  } as unknown as API;
  const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
  const button = (): HTMLButtonElement => {
    const el = visibleTools(ctx, 'start')
      .find((t) => t.id === 'storybook/dark-mode')
      ?.render(ctx);
    if (!(el instanceof HTMLButtonElement)) throw new Error('no button');
    return el;
  };
  const base = (): unknown => (getConfig().theme as { base?: string } | undefined)?.base;

  beforeAll(async () => {
    localStorage.removeItem(STORAGE_KEY);
    await import('../../src/ui/addons/darkMode/manager');
    loadAddons(api);
  });

  test('before a story is drawn, as on an MDX page, the toggle is for the canvas', () => {
    expect(button().title).toBe('Change components to dark mode');
    button().click();
    expect([base(), docsColors().mode]).toEqual(['light', 'dark']);
    // No story uses the hooks: the toggle switches everything, and the canvas follows again
    dispatchEvent(STORY_RENDERED, ['a--b']);
    expect(button().title).toBe('Change theme to dark mode');
    button().click();
    expect([base(), docsColors().mode]).toEqual(['dark', 'dark']);
    button().click();
    expect([base(), docsColors().mode]).toEqual(['light', 'light']);
    localStorage.removeItem(STORAGE_KEY);
  });

  test('starts with the OS setting and follows it until someone chooses', () => {
    expect(base()).toBe('light');
    expect(document.body.classList.contains('light')).toBe(true);
    expect(button().title).toBe('Change theme to dark mode');
    os(true);
    expect(base()).toBe('dark');
    expect(sent.at(-1)).toBe(true);
    os(false);
    expect(base()).toBe('light');
  });

  test("a story's current applies on a first visit; its themes and classes are saved", () => {
    localStorage.removeItem(STORAGE_KEY);
    param = { current: 'dark', dark: { appBg: 'black' }, darkClass: ['night', 'x'] };
    button();
    expect(getConfig().theme).toMatchObject({ base: 'dark', appBg: 'black' });
    expect(document.body.classList.contains('night')).toBe(true);
    expect(readStore()).toMatchObject({ current: 'dark', darkClass: ['night', 'x'] });
    // The story chose: the OS no longer switches it.
    os(false);
    expect(base()).toBe('dark');
    // The same parameters again change nothing.
    button();
    expect(base()).toBe('dark');
  });

  test('the toggle switches, saves the choice and tells the canvas', () => {
    button().click();
    expect(base()).toBe('light');
    expect(sent.at(-1)).toBe(false);
    expect(readStore()).toMatchObject({ current: 'light', userHasExplicitlySetTheTheme: true });
    expect(button().title).toBe('Change theme to dark mode');
    param = { current: 'dark', lightClass: 'day' };
    button();
    expect(base()).toBe('light');
    expect(document.body.classList.contains('day')).toBe(true);
    os(true);
    expect(base()).toBe('light');
  });

  test('UPDATE_DARK_MODE from a story, story changes re-send the mode', () => {
    dispatchEvent('UPDATE_DARK_MODE', ['dark']);
    expect(base()).toBe('dark');
    dispatchEvent('UPDATE_DARK_MODE', []);
    expect(base()).toBe('light');
    sent.length = 0;
    dispatchEvent('storyChanged', ['a--b']);
    dispatchEvent('docsRendered', ['a--docs']);
    expect(sent).toEqual([false, false]);
  });

  test('with stylePreview the toggle switches the canvas alone, and keeps doing so', () => {
    param = { stylePreview: true };
    expect(button().title).toBe('Change components to dark mode');
    button().click();
    expect([base(), sent.at(-1), docsColors().mode]).toEqual(['light', true, 'dark']);
    expect(document.body.classList.contains('dark')).toBe(false);
    expect(readStore()).toMatchObject({ canvas: 'dark' });
    expect(button().title).toBe('Change components to light mode');
    button().click();
    expect([base(), sent.at(-1), docsColors().mode]).toEqual(['light', false, 'light']);
  });

  test('docs pages get the project’s colors for the mode of the canvas', () => {
    param = { stylePreview: true, dark: { appBg: '#101114' } };
    button().click();
    expect(getConfig().theme).not.toMatchObject({ appBg: '#101114' });
    expect(docsColors()).toMatchObject({ mode: 'dark', theme: { base: 'dark', appBg: '#101114' } });
    button().click();
  });

  test('a preview that uses the hooks is switched alone too', () => {
    param = {};
    expect(button().title).toBe('Change theme to dark mode');
    dispatchEvent(FOLLOWS_EVENT, []);
    expect(button().title).toBe('Change components to dark mode');
  });
});

describe('preview', () => {
  test('stylePreview puts the classes on the class target, and follows DARK_MODE', async () => {
    writeStore({ current: 'dark' });
    const { decorators } = await import('../../src/ui/addons/darkMode/preview');
    const { emit } = await import('../../src/story/run/hub');
    const html = document.documentElement;
    const context = {
      parameters: { darkMode: { stylePreview: true, classTarget: 'html' } },
    } as unknown as StoryContext;
    const [decorator] = decorators;
    expect(decorator?.(() => 'story', context)).toBe('story');
    expect(html.classList.contains('dark')).toBe(true);
    emit(DARK_MODE_EVENT_NAME, false);
    // A docs page has no current story: the last one drawn says where the classes go.
    expect(html.classList.contains('dark')).toBe(false);
    expect(html.classList.contains('light')).toBe(true);
    decorator?.(() => 'story', { parameters: {} } as unknown as StoryContext);
    expect(html.classList.contains('light')).toBe(true);
  });

  test('a docs page is drawn again when the mode changes, and only then', async () => {
    writeStore({ current: 'light' });
    const { decorators } = await import('../../src/ui/addons/darkMode/preview');
    const { emit, off, on } = await import('../../src/story/run/hub');
    let drawn = 0;
    const count = (): void => {
      drawn += 1;
    };
    on('updateGlobals', count);
    decorators[0]?.(() => 'story', { parameters: {} } as unknown as StoryContext);
    emit(DARK_MODE_EVENT_NAME, false);
    expect(drawn).toBe(0);
    emit(DARK_MODE_EVENT_NAME, true);
    // The UI says it again when the page is there
    emit(DARK_MODE_EVENT_NAME, true);
    expect(drawn).toBe(1);
    off('updateGlobals', count);
  });

  test('the hooks announce themselves once loaded', async () => {
    const { hub } = await import('../../src/story/run/hub');
    const announced = (): number =>
      hub().queued.filter(([event]) => event === FOLLOWS_EVENT).length;
    const before = announced();
    await import('../../src/ui/addons/darkMode/index');
    await import('../../src/ui/addons/darkMode/react');
    expect(announced() - before).toBe(2);
  });

  test('useDarkMode: the saved mode, then DARK_MODE events', async () => {
    writeStore({ current: 'dark' });
    const { useDarkMode } = await import('../../src/ui/addons/darkMode/index');
    const { runEffects, withHooks } = await import('../../src/story/run/previewHooks');
    const { emit } = await import('../../src/story/run/hub');
    const context = { id: 'x--y', parameters: {} } as unknown as StoryContext;
    expect(withHooks('d', context, useDarkMode)).toBe(true);
    runEffects();
    emit(DARK_MODE_EVENT_NAME, false);
    expect(withHooks('d', context, useDarkMode)).toBe(false);
  });

  test('what is behind a story that follows the mode is dark with it', async () => {
    writeStore({ current: 'dark' });
    const { useDarkMode } = await import('../../src/ui/addons/darkMode/index');
    const { withHooks } = await import('../../src/story/run/previewHooks');
    const box = document.createElement('div');
    box.className = 'sbdocs-preview';
    box.dataset['soroeTheme'] = 'light';
    const canvasElement = document.createElement('div');
    box.append(canvasElement);
    const docs = { id: 'x--docs', viewMode: 'docs', canvasElement } as unknown as StoryContext;
    withHooks('d', docs, useDarkMode);
    expect(box.dataset['soroeTheme']).toBe('dark');
    // With `parameters.docs.theme` the box is that of the page
    delete box.dataset['soroeTheme'];
    withHooks('d', docs, useDarkMode);
    expect(box.dataset['soroeTheme']).toBeUndefined();
    const alone = { id: 'x--alone', viewMode: 'story', canvasElement } as unknown as StoryContext;
    withHooks('d', alone, useDarkMode);
    expect(document.documentElement.dataset['soroeDark']).toBe('');
    delete document.documentElement.dataset['soroeDark'];
  });

  test('useDarkMode follows the OS until a mode is saved', async () => {
    localStorage.clear();
    const { useDarkMode } = await import('../../src/ui/addons/darkMode/index');
    const { withHooks } = await import('../../src/story/run/previewHooks');
    osDark = true;
    const context = { id: 'x--os', parameters: {} } as unknown as StoryContext;
    expect(withHooks('d', context, useDarkMode)).toBe(true);
    osDark = false;
  });

  test('useDarkMode for React components', async () => {
    writeStore({ current: 'light' });
    const { act, createElement } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { useDarkMode } = await import('../../src/ui/addons/darkMode/react');
    const { emit } = await import('../../src/story/run/hub');
    function Probe(): string {
      return useDarkMode() ? 'dark' : 'light';
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    await act(async () => {
      root.render(createElement(Probe));
    });
    expect(host.textContent).toBe('light');
    await act(async () => {
      emit(DARK_MODE_EVENT_NAME, true);
    });
    expect(host.textContent).toBe('dark');
    await act(async () => {
      root.unmount();
    });
  });

  test('a broken saved value reads as nothing', () => {
    localStorage.setItem(STORAGE_KEY, '{nope');
    expect(readStore()).toEqual({});
    localStorage.setItem(STORAGE_KEY, '42');
    expect(readStore()).toEqual({});
  });
});

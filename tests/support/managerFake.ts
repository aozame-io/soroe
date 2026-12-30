/** One fake manager API per test process (the registry and the addon store are global, like in the UI). */
import type { API, Listener } from '../../src/ui/manager/apiTypes';
import { dispatchEvent, listen, type ManagerContext } from '../../src/ui/manager/registry';
import { loadAddons } from '../../src/ui/manager/storybookApi';

export function ctx(over: Partial<ManagerContext> = {}): ManagerContext {
  return {
    storyId: 'a--b',
    entry: undefined,
    viewMode: 'story',
    args: {},
    initialArgs: {},
    argTypes: {},
    parameters: {},
    globals: {},
    storyGlobals: {},
    userGlobals: {},
    globalTypes: {},
    ...over,
  };
}

/** A stand-in for the API the UI builds (the real one needs the DOM). */
function fakeApi(): { api: API; globals: Record<string, unknown>; args: Record<string, unknown> } {
  const globals: Record<string, unknown> = { theme: 'light' };
  const args: Record<string, unknown> = { label: 'Hi' };
  const addonState = new Map<string, unknown>();
  const unsupported = (): never => {
    throw new Error('not in the fake');
  };
  const api: API = {
    clearStatuses: unsupported,
    getCurrentStoryData: () => ({
      id: 'a--b',
      type: 'story',
      title: 'A',
      name: 'B',
      importPath: './a.stories.ts',
      tags: [],
      args,
      initialArgs: { label: 'Hi' },
      argTypes: {},
      parameters: { notes: 'hello' },
    }),
    // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- API と同じ形の置き物
    getCurrentParameter: <S>(k: string): S | undefined =>
      k === 'notes' ? ('hello' as S) : undefined,
    getData: () => undefined,
    getUrlState: () => ({ storyId: 'a--b', viewMode: 'story', path: '/story/a--b' }),
    getQueryParam: () => undefined,
    getGlobals: () => globals,
    getStoryGlobals: () => ({}),
    getUserGlobals: () => globals,
    getGlobalTypes: () => ({}),
    updateGlobals: (g) => {
      Object.assign(globals, g);
    },
    updateStoryArgs: (_s, a) => {
      Object.assign(args, a);
    },
    resetStoryArgs: () => undefined,
    navigate: unsupported,
    selectStory: unsupported,
    getShortcutKeys: () => ({}),
    getIsFullscreen: () => false,
    getIsPanelShown: () => true,
    getIsNavShown: () => true,
    openInEditor: unsupported,
    addStatusFilters: unsupported,
    removeStatusFilters: unsupported,
    resetStatusFilters: unsupported,
    setAllStatusFilters: unsupported,
    changeSettingsTab: unsupported,
    closeSettings: unsupported,
    emit: (event, ...a) => {
      dispatchEvent(event, a);
    },
    on: (event, fn) => listen(event, fn),
    off: () => undefined,
    once: (event, fn) => listen(event, fn),
    getChannel: () => ({
      emit: (event: string, ...a: unknown[]) => {
        dispatchEvent(event, a);
      },
      on: (event: string, fn: Listener) => {
        listen(event, fn);
      },
      off: () => undefined,
      once: (event: string, fn: Listener) => {
        listen(event, fn);
      },
      addListener: (event: string, fn: Listener) => {
        listen(event, fn);
      },
      removeListener: () => undefined,
      last: () => undefined,
    }),
    setAddonShortcut: (_id, s) => Promise.resolve(s),
    // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- API と同じ形の置き物
    getAddonState: <S>(id: string): S | undefined => addonState.get(id) as S | undefined,
    setAddonState: <S>(id: string, s: S | ((p: S | undefined) => S)): Promise<S> => {
      const v =
        typeof s === 'function' ? (s as (p: S | undefined) => S)(addonState.get(id) as S) : s;
      addonState.set(id, v);
      return Promise.resolve(v);
    },
    togglePanel: () => undefined,
    togglePanelPosition: () => undefined,
    toggleNav: () => undefined,
    toggleToolbar: () => undefined,
    toggleFullscreen: () => undefined,
    getSelectedPanel: () => undefined,
    setSelectedPanel: () => undefined,
    addNotification: () => undefined,
    clearNotification: () => undefined,
    setOptions: unsupported,
    refresh: () => undefined,
  };
  return { api, globals, args };
}

export const fake = fakeApi();
loadAddons(fake.api);

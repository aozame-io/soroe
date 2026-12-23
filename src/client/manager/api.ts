/** Builds the Storybook-shaped `API` object on top of the manager app, and starts the addons. */
import {
  FORCE_RE_RENDER,
  FORCE_REMOUNT,
  RESET_STORY_ARGS,
  SELECT_STORY,
  UPDATE_GLOBALS,
  UPDATE_STORY_ARGS,
} from '../../coreEvents';
import { resolveStoryId } from '../../csf/storyLinks';
import { isRecord, stringArray, stringOr } from '../../guards';
import type { Args, Globals } from '../../types';
import type { App } from './app';
import { managerContext } from './context';
import { sendToServer } from './devServer';
import { setStateReader } from './hooks';
import { applyLayout, shownParts, togglePanelPosition, toggleToolbar } from './layout';
import { storeOpen } from './narrow';
import { openInEditor } from './openInEditor';
import { addShortcut, dispatchEvent, listen, registry, send, setConfig } from './registry';
import { isPage, showPage } from './settings/pages';
import { closeSettings, openSettings } from './settings/settings';
import { shortcutKeys } from './settings/shortcuts';
import { statusFilterApi } from './sidebar/statuses';
import { state, store } from './state';
import { clearStatuses, connectStatuses } from './statusApi';
import { loadAddons, routerData, type API, type Channel, type Listener } from './storybookApi';
import { remount } from './toolbar/autoplay';
import { registerEssentials } from './toolbar/essentials';
import { drawToolbarOnce } from './toolbar/toolbarOnce';
import { notify } from './ui';
import { syncUrl } from './url';

/**
 * The API is typed like Storybook's (`getAddonState<S>()`): the addon that stored a value knows
 * its shape. This is the one place that trusts it.
 */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 上の説明のとおり、型は呼び出し側が決める
function unsafeCast<S>(value: unknown): S {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同上
  return value as S;
}

type Ops = Pick<App, 'select' | 'setGlobals' | 'post' | 'renderPanel' | 'renderToolbar'>;

function findStory(idOrTitle: string | undefined, name: string | undefined): string | undefined {
  if (idOrTitle === undefined) return state.selectedId;
  if (name === undefined && idOrTitle in state.index.entries) return idOrTitle;
  const entries = Object.values(state.index.entries);
  return resolveStoryId(
    entries,
    name === undefined ? { title: idOrTitle } : { title: idOrTitle, name },
  );
}

/** Core events an addon can emit to drive the UI, as in Storybook. Returns true when handled. */
function handleCoreEvent(api: API, ops: Ops, event: string, payload: unknown): boolean {
  const p = isRecord(payload) ? payload : {};
  switch (event) {
    case UPDATE_GLOBALS: {
      if (isRecord(p['globals'])) api.updateGlobals(p['globals']);
      return true;
    }
    case UPDATE_STORY_ARGS: {
      if (isRecord(p['updatedArgs'])) api.updateStoryArgs(undefined, p['updatedArgs']);
      return true;
    }
    case RESET_STORY_ARGS: {
      api.resetStoryArgs(undefined, stringArray(p['argNames']));
      return true;
    }
    case FORCE_RE_RENDER:
    case FORCE_REMOUNT: {
      remount(ops);
      return true;
    }
    case SELECT_STORY: {
      api.selectStory(stringOr(p['storyId']) ?? stringOr(p['kind']), stringOr(p['story']));
      return true;
    }
    default: {
      return false;
    }
  }
}

function channelFor(getApi: () => API, ops: Ops): Channel {
  const unsubscribers = new Map<Listener, (() => void)[]>();
  const on = (event: string, fn: Listener): void => {
    const off = listen(event, fn);
    unsubscribers.set(fn, [...(unsubscribers.get(fn) ?? []), off]);
  };
  const off = (_event: string, fn: Listener): void => {
    for (const u of unsubscribers.get(fn) ?? []) u();
    unsubscribers.delete(fn);
  };
  return {
    emit: (event, ...args) => {
      if (handleCoreEvent(getApi(), ops, event, args[0])) return;
      send(event, args);
      dispatchEvent(event, args);
    },
    on,
    off,
    once: (event, fn) => {
      const wrapped = (...args: never[]): void => {
        off(event, wrapped);
        fn(...args);
      };
      on(event, wrapped);
    },
    addListener: on,
    removeListener: off,
    last: (event) => registry().last.get(event),
  };
}

function layoutToggle(key: 'panelOpen' | 'sidebarOpen' | 'fullscreen', app: App) {
  return (toggle?: boolean): void => {
    state[key] = toggle ?? !state[key];
    if (key !== 'fullscreen') storeOpen(key);
    applyLayout(app);
  };
}

function createApi(app: App, ops: Ops = app): API {
  const refresh = (): void => {
    drawToolbarOnce(() => {
      ops.renderToolbar();
      ops.renderPanel();
    });
  };
  const addonState = new Map<string, unknown>();
  const api: API = {
    ...statusFilterApi((next) => {
      state.statusFilters = next;
      syncUrl();
      app.renderSidebar();
    }),
    clearStatuses,
    getCurrentStoryData: () => {
      const entry =
        state.selectedId === undefined ? undefined : state.index.entries[state.selectedId];
      if (entry === undefined) return undefined;
      const { id, type, title, name, importPath, tags } = entry;
      return {
        id,
        type,
        title,
        name,
        importPath,
        tags,
        args: state.args,
        initialArgs: state.initialArgs,
        argTypes: state.argTypes,
        parameters: state.parameters,
      };
    },
    getCurrentParameter: (key) => unsafeCast(state.parameters[key]),
    getData: (id) => state.index.entries[id],
    getUrlState: () => routerData({ storyId: state.selectedId, viewMode: state.viewMode }),
    getQueryParam: (key) => new URLSearchParams(location.search).get(key) ?? undefined,
    getGlobals: () => managerContext().globals,
    getStoryGlobals: () => state.storyGlobals,
    getUserGlobals: () => state.globals,
    getGlobalTypes: () => state.globalTypes,
    updateGlobals: (globals: Globals) => {
      ops.setGlobals(globals);
    },
    updateStoryArgs: (_story, args: Args) => {
      Object.assign(state.args, args);
      ops.post({ type: 'updateArgs', args });
    },
    resetStoryArgs: (_story, argNames) => {
      ops.post(
        argNames === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys: argNames },
      );
    },
    navigate: (url) => {
      const story = /^\/(?:story|docs)\/(?<id>.+)$/u.exec(url)?.groups?.['id'];
      if (story !== undefined) ops.select(story);
      else if (isPage(url)) {
        showPage(app, url);
        syncUrl(false);
      }
    },
    selectStory: (idOrTitle, name) => {
      const id = findStory(idOrTitle, name);
      if (id !== undefined) ops.select(id);
    },
    emit: (event, ...args) => {
      channel.emit(event, ...args);
    },
    on: (event, fn) => {
      channel.on(event, fn);
      return () => {
        channel.off(event, fn);
      };
    },
    off: (event, fn) => {
      channel.off(event, fn);
    },
    once: (event, fn) => {
      channel.once(event, fn);
      return () => {
        channel.off(event, fn);
      };
    },
    getChannel: () => channel,
    setAddonShortcut: (addonId, shortcut) => {
      addShortcut({
        id: `${addonId}-${shortcut.actionName}`,
        label: shortcut.label,
        keys: shortcut.defaultShortcut,
        run: shortcut.action,
        showInMenu: shortcut.showInMenu,
      });
      return Promise.resolve(shortcut);
    },
    getShortcutKeys: shortcutKeys,
    openInEditor,
    changeSettingsTab: (tab) => {
      if (tab === 'about' || tab === 'shortcuts' || tab === 'language' || tab === 'theme')
        openSettings(app, tab);
    },
    closeSettings: () => {
      closeSettings(app);
    },
    getAddonState: (id) => unsafeCast(addonState.get(id)),
    setAddonState: <S>(id: string, next: S | ((previous: S | undefined) => S)): Promise<S> => {
      const value =
        typeof next === 'function'
          ? unsafeCast<(previous: S | undefined) => S>(next)(unsafeCast(addonState.get(id)))
          : next;
      addonState.set(id, value);
      refresh();
      return Promise.resolve(value);
    },
    togglePanel: layoutToggle('panelOpen', app),
    getIsFullscreen: () => state.fullscreen,
    getIsPanelShown: () => shownParts().panel,
    getIsNavShown: () => shownParts().sidebar,
    togglePanelPosition: (position) => {
      if (position === undefined || position !== state.panelPosition) togglePanelPosition(app);
    },
    toggleNav: layoutToggle('sidebarOpen', app),
    toggleFullscreen: layoutToggle('fullscreen', app),
    toggleToolbar: (toggle) => {
      if (toggle === undefined || toggle !== state.toolbarOpen) toggleToolbar(app);
    },
    getSelectedPanel: () => state.activePanel,
    setSelectedPanel: (id) => {
      state.panelTab = id;
      store.set('panelTab', id);
      ops.renderPanel();
    },
    addNotification: (n) => {
      notify(
        n.content.subHeadline === undefined
          ? n.content.headline
          : `${n.content.headline} — ${n.content.subHeadline}`,
      );
    },
    clearNotification: () => undefined,
    setOptions: (options) => {
      setConfig(options);
    },
    refresh,
  };
  const channel = channelFor(() => api, ops);
  return api;
}

/** Wires the registry to the app, registers the built-ins, then runs every `addons.register`. */
export function startAddons(app: App): void {
  const reg = registry();
  reg.send = (event, args) => {
    app.post({ type: 'addonEvent', event, args });
    sendToServer(event, args);
  };
  const api = createApi(app);
  reg.refresh = api.refresh;
  reg.receive = (event, args) => {
    if (handleCoreEvent(api, app, event, args[0])) return;
    sendToServer(event, args);
    dispatchEvent(event, args);
  };
  setStateReader(() => ({
    ...routerData({ storyId: state.selectedId, viewMode: state.viewMode }),
    index: state.index.entries,
    selectedPanel: state.activePanel,
  }));
  connectStatuses(() => {
    app.renderSidebar();
    api.refresh();
  });
  registerEssentials(app);
  loadAddons(api);
}

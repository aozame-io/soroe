/**
 * Storybook's manager hooks (`useGlobals`, `useParameter`, `useChannel`, …) for DOM addons.
 *
 * There is no React here: a panel's or tool's `render` runs again whenever the story, args,
 * globals or addon state change, and the hooks read the current values each time. `useChannel`
 * subscribes once per call site (per addon element) and always calls the latest handlers.
 */
import { SHARED_STATE_CHANGED } from '../../coreEvents';
import type { ViewMode } from '../../shared/channel/channel';
import type { ArgTypes, Args, Globals, GlobalType, IndexEntry } from '../../shared/types';
import type { API, Listener } from './apiTypes';
import { currentApi, setSlotRunner } from './storybookApi';

type Slot = { id: string; index: number };
let slot: Slot | undefined;

type ChannelSite = { handlers: Record<string, Listener>; subscribed: Set<string> };
const sites = new Map<string, ChannelSite>();

setSlotRunner((id, fn) => {
  const outer = slot;
  slot = { id, index: 0 };
  try {
    return fn();
  } finally {
    slot = outer;
  }
});

function nextSiteKey(s: Slot): string {
  const key = `${s.id}#${s.index}`;
  s.index += 1;
  return key;
}

export function useStorybookApi(): API {
  const api = currentApi();
  if (api === undefined) throw new Error('Manager hooks can only be used once the UI started.');
  return api;
}

export type StorybookState = {
  storyId: string | undefined;
  viewMode: ViewMode;
  path: string;
  /** Story index entries by id. */
  index: Record<string, IndexEntry>;
  selectedPanel: string | undefined;
};

/** Set by api.ts. */
let readState: () => StorybookState = () => ({
  storyId: undefined,
  viewMode: 'story',
  path: '/',
  index: {},
  selectedPanel: undefined,
});
export function setStateReader(fn: () => StorybookState): void {
  readState = fn;
}

export function useStorybookState(): StorybookState {
  return readState();
}

/**
 * Listens to channel events while the addon is shown; returns `emit`. Same as Storybook's
 * `useChannel(eventMap, deps)` (deps are not needed: the latest handlers are always used).
 */
export function useChannel(eventMap: Record<string, Listener>, _deps: unknown[] = []): API['emit'] {
  const api = useStorybookApi();
  if (slot === undefined) {
    Object.entries(eventMap).forEach(([event, fn]) => {
      api.on(event, fn);
    });
    return api.emit;
  }
  const key = nextSiteKey(slot);
  const site = sites.get(key) ?? { handlers: {}, subscribed: new Set<string>() };
  sites.set(key, site);
  site.handlers = eventMap;
  Object.keys(eventMap).forEach((event) => {
    if (site.subscribed.has(event)) return;
    site.subscribed.add(event);
    api.on(event, (...args: never[]) => {
      site.handlers[event]?.(...args);
    });
  });
  return api.emit;
}

export function useParameter<S>(key: string, defaultValue?: S): S | undefined {
  return useStorybookApi().getCurrentParameter<S>(key) ?? defaultValue;
}

export function useGlobals(): [
  globals: Globals,
  updateGlobals: (globals: Globals) => void,
  storyGlobals: Globals,
  userGlobals: Globals,
] {
  const api = useStorybookApi();
  return [api.getGlobals(), api.updateGlobals, api.getStoryGlobals(), api.getUserGlobals()];
}

export function useGlobalTypes(): Record<string, GlobalType> {
  return useStorybookApi().getGlobalTypes();
}

export function useArgs(): [
  args: Args,
  updateArgs: (args: Args) => void,
  resetArgs: (argNames?: string[]) => void,
  initialArgs: Args,
] {
  const api = useStorybookApi();
  const data = api.getCurrentStoryData();
  return [
    data?.args ?? {},
    (args) => {
      api.updateStoryArgs(data, args);
    },
    (argNames) => {
      api.resetStoryArgs(data, argNames);
    },
    data?.initialArgs ?? {},
  ];
}

export function useArgTypes(): ArgTypes {
  return useStorybookApi().getCurrentStoryData()?.argTypes ?? {};
}

type Setter<S> = (state: S | ((previous: S | undefined) => S)) => void;

/** State kept in the manager, shared by every element of the addon. */
export function useAddonState<S>(addonId: string, defaultState?: S): [S | undefined, Setter<S>] {
  const api = useStorybookApi();
  const value = api.getAddonState<S>(addonId) ?? defaultState;
  return [
    value,
    (next) => {
      void api.setAddonState<S>(addonId, next);
    },
  ];
}

/** Like `useAddonState`, and also sent to the preview (`useSharedState` there gets it). */
export function useSharedState<S>(stateId: string, defaultState?: S): [S | undefined, Setter<S>] {
  const api = useStorybookApi();
  const emit = useChannel({
    [`${SHARED_STATE_CHANGED}-client-${stateId}`]: (value: never) => {
      void api.setAddonState(stateId, value);
    },
  });
  const [value, set] = useAddonState(stateId, defaultState);
  return [
    value,
    (next) => {
      set(next);
      emit(`${SHARED_STATE_CHANGED}-manager-${stateId}`, api.getAddonState(stateId));
    },
  ];
}

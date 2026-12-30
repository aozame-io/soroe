/**
 * `storybook/manager-api` for React addons (compat mode, `managerMode: 'react'`).
 *
 * The same registry as the lightweight API (`@soroe/soroe/manager`), but `render` is a React
 * component: each addon element gets its own React root inside the DOM node the UI shows, and the
 * hooks are real React hooks that re-render when the story, args, globals or addon state change.
 */
import {
  createElement,
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { SHARED_STATE_CHANGED } from '../../coreEvents';
import type { StatusesByStoryIdAndTypeId } from '../../shared/status/statusStore';
import type { API, Listener } from '../manager/apiTypes';
import {
  useArgs as lightArgs,
  useArgTypes as lightArgTypes,
  useGlobals as lightGlobals,
  useGlobalTypes as lightGlobalTypes,
  useParameter as lightParameter,
  useStorybookApi as lightApi,
  useStorybookState as lightState,
  type StorybookState,
} from '../manager/hooks';
import { internal_fullStatusStore as fullStatusStore } from '../manager/statusApi';
import {
  addons as core,
  types,
  type Addon_BaseType,
  type Addon_PageType,
} from '../manager/storybookApi';
import { ThemeProvider } from './styled';
import { managerTheme } from './theming';

import s from './compat.module.css';

export { types } from '../manager/storybookApi';
export type { API } from '../manager/apiTypes';
export type { StorybookState } from '../manager/hooks';
export { experimental_getStatusStore, internal_fullStatusStore } from '../manager/statusApi';

let version = 0;
const subscribers = new Set<() => void>();

/** Called before every redraw of the UI: hooks re-read their values. */
function bump(): void {
  version += 1;
  subscribers.forEach((fn) => {
    fn();
  });
}

function subscribe(fn: () => void): () => void {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

function useVersion(): void {
  useSyncExternalStore(subscribe, () => version);
}

type Mount = { el: HTMLElement; root: Root };
const mounts = new Map<string, Mount>();

/** Renders the addon's component into its own root and returns the (stable) host element. */
function mount(
  id: string,
  type: ComponentType<Record<string, unknown>> | ComponentType,
  props: object,
): HTMLElement {
  let m = mounts.get(id);
  if (m === undefined) {
    const el = document.createElement('div');
    el.className = s['react-addon'] ?? '';
    el.dataset['addon'] = id;
    m = { el, root: createRoot(el) };
    mounts.set(id, m);
  }
  bump();
  m.root.render(
    createElement(ThemeProvider, { theme: managerTheme() }, createElement(type, { ...props })),
  );
  return m.el;
}

type RenderProps = { active?: boolean; key?: string };

type RenderComponent = ComponentType<RenderProps> | ((props: RenderProps) => ReactNode);

/** An addon element as Storybook's React addons declare it: `render` is a component. */
export type Addon =
  | (Omit<Addon_BaseType, 'render' | 'title'> & {
      /** A component may use hooks, for example to show a count. */
      title?: string | ComponentType;
      render: RenderComponent;
    })
  | (Omit<Addon_PageType, 'render'> & { render: RenderComponent });

function add(id: string, addon: Addon): void {
  const component = addon.render as ComponentType<Record<string, unknown>>;
  if (addon.type === types.experimental_PAGE) {
    core.add(id, { ...addon, render: () => mount(id, component, {}) });
    return;
  }
  // A title function is a component too (it may use hooks, such as the count of designs)
  const { title, ...rest } = addon;
  const shown = typeof title === 'function' ? () => mount(`${id}:title`, title, {}) : title;
  core.add(id, {
    ...rest,
    ...(shown === undefined ? {} : { title: shown }),
    render: (props) => mount(id, component, props),
  });
}

/** Same members as Storybook's `addons`; `add` takes React components. */
export const addons = { ...core, add };

export function useStorybookApi(): API {
  return lightApi();
}

export function useStorybookState(): StorybookState {
  useVersion();
  return lightState();
}

export function useParameter<S>(key: string, defaultValue?: S): S | undefined {
  useVersion();
  return lightParameter(key, defaultValue);
}

export function useGlobals(): ReturnType<typeof lightGlobals> {
  useVersion();
  return lightGlobals();
}

export function useGlobalTypes(): ReturnType<typeof lightGlobalTypes> {
  useVersion();
  return lightGlobalTypes();
}

export function useArgs(): ReturnType<typeof lightArgs> {
  useVersion();
  return lightArgs();
}

export function useArgTypes(): ReturnType<typeof lightArgTypes> {
  useVersion();
  return lightArgTypes();
}

type Setter<S> = (state: S | ((previous: S) => S)) => void;

export function useAddonState<S>(addonId: string, defaultState: S): [S, Setter<S>] {
  useVersion();
  const api = useStorybookApi();
  const value = api.getAddonState<S>(addonId) ?? defaultState;
  const set = useCallback<Setter<S>>(
    (next) => {
      const previous = api.getAddonState<S>(addonId) ?? defaultState;
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- S が関数でない限り、関数なら更新関数（React の setState と同じ決まり）
      const resolved = typeof next === 'function' ? (next as (p: S) => S)(previous) : next;
      void api.setAddonState<S>(addonId, resolved);
    },
    [api, addonId, defaultState],
  );
  return [value, set];
}

/** Subscribes while mounted; the latest handlers are called. Returns `emit`. */
export function useChannel(eventMap: Record<string, Listener>, deps: unknown[] = []): API['emit'] {
  const api = useStorybookApi();
  const handlers = useRef(eventMap);
  handlers.current = eventMap;
  const events = Object.keys(eventMap).join('\n');
  useEffect(() => {
    const offs = events
      .split('\n')
      .filter((e) => e !== '')
      .map((event) =>
        api.on(event, (...args: never[]) => {
          handlers.current[event]?.(...args);
        }),
      );
    return () => {
      offs.forEach((off) => {
        off();
      });
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Storybook と同じく、呼び出し側が deps を決める
  }, [api, events, ...deps]);
  return api.emit;
}

/** Like `useAddonState`, and also sent to the preview (`useSharedState` there gets it). */
export function useSharedState<S>(stateId: string, defaultState: S): [S, Setter<S>] {
  const api = useStorybookApi();
  const [value, set] = useAddonState(stateId, defaultState);
  const emit = useChannel({
    [`${SHARED_STATE_CHANGED}-client-${stateId}`]: (next: never) => {
      void api.setAddonState(stateId, next);
    },
  });
  const share = useCallback<Setter<S>>(
    (next) => {
      set(next);
      emit(`${SHARED_STATE_CHANGED}-manager-${stateId}`, api.getAddonState(stateId));
    },
    [api, emit, set, stateId],
  );
  return [value, share];
}

/** Storybook's `experimental_useStatusStore(selector)`: re-renders when a status changes. */
export function experimental_useStatusStore(): StatusesByStoryIdAndTypeId;
export function experimental_useStatusStore<T>(
  selector: (statuses: StatusesByStoryIdAndTypeId) => T,
): T;
export function experimental_useStatusStore<T>(
  selector?: (statuses: StatusesByStoryIdAndTypeId) => T,
): T | StatusesByStoryIdAndTypeId {
  // oxlint-disable-next-line react-hooks/rules-of-hooks -- Storybook の名前（experimental_ 付き）のままのフック
  const all = useSyncExternalStore(fullStatusStore.onAllStatusChange, fullStatusStore.getAll);
  return selector === undefined ? all : selector(all);
}

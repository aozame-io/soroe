/**
 * Addon registry of the manager UI. Addons call `register()` (from `web-catalog/manager`) when
 * their module is imported; `boot()` runs every setup with the API once the UI exists.
 *
 * Kept on `globalThis` so that addons bundled against another copy of the package still land here.
 */
import type { ArgTypes, Args, Globals, GlobalType, IndexEntry, Parameters } from '../../types';
import type { ViewMode } from '../channel';

/** What panels and tools see. Read-only snapshot of the manager state. */
export type ManagerContext = {
  storyId: string | undefined;
  entry: IndexEntry | undefined;
  viewMode: ViewMode;
  args: Args;
  initialArgs: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
  globals: Globals;
  globalTypes: Record<string, GlobalType>;
};

export type PanelSpec = {
  /** Unique id (also stored as the last opened tab). */
  id: string;
  title: string;
  /** Lower comes first. Built-in panels use 10–50. Default 100. */
  order?: number;
  /** Hide the tab when this returns false (e.g. no `parameters.design`). */
  match?: (ctx: ManagerContext) => boolean;
  /** Small counter next to the title (hidden when 0 or undefined). */
  badge?: (ctx: ManagerContext) => number | string | undefined;
  /** Status dot next to the title: `running`, `passed`, `failed` or `warning`. */
  status?: (ctx: ManagerContext) => 'running' | 'passed' | 'failed' | 'warning' | undefined;
  /**
   * Draws the panel. Return the content to replace `el`'s children with, or `undefined`
   * after updating `el` yourself (e.g. to keep focus in an input).
   */
  render: (ctx: ManagerContext, el: HTMLElement) => Node | string | null | undefined;
};

export type ToolSpec = {
  id: string;
  /** Lower comes first. Built-in tools use 10–50. Default 100. */
  order?: number;
  /** `start` (default) after zoom/backgrounds/…, `end` next to the fullscreen / link buttons. */
  area?: 'start' | 'end';
  /** Hide the tool when this returns false. */
  match?: (ctx: ManagerContext) => boolean;
  render: (ctx: ManagerContext) => Node | (Node | null)[] | null;
};

export type ShortcutSpec = {
  /** `KeyboardEvent.key`, compared case-insensitively. Ignored while typing in an input. */
  key: string;
  description?: string;
  run: () => void;
};

type Listener = (payload: unknown) => void;
type StoryListener = (ctx: ManagerContext) => void;

export type ManagerApi = {
  /** Id the addon registered with. */
  readonly id: string;
  addPanel: (panel: PanelSpec) => void;
  addTool: (tool: ToolSpec) => void;
  addShortcut: (shortcut: ShortcutSpec) => void;
  getContext: () => ManagerContext;
  setGlobals: (patch: Globals) => void;
  updateArgs: (patch: Args) => void;
  resetArgs: (keys?: string[]) => void;
  selectStory: (id: string) => void;
  /** Remount the story and run `play` again. */
  rerun: () => void;
  /** Send an event to the preview (`on()` from `web-catalog/preview-api`). */
  emit: (event: string, payload?: unknown) => void;
  /** Listen to `emit()` calls from the preview. Returns an unsubscribe function. */
  on: (event: string, handler: Listener) => () => void;
  /** Called after another story or docs page was selected. */
  onStoryChange: (fn: StoryListener) => () => void;
  /** Redraw the toolbar and the panel (after your own state changed). */
  refresh: () => void;
  /** Persists small JSON values in localStorage, namespaced by the addon id. */
  store: { get: (key: string) => unknown; set: (key: string, value: unknown) => void };
  /** Shows a short message at the bottom of the screen. */
  notify: (text: string) => void;
};

/** What the manager's main module plugs in. */
export type RegistryBridge = Omit<
  ManagerApi,
  'id' | 'addPanel' | 'addTool' | 'addShortcut' | 'on' | 'onStoryChange' | 'store'
> & {
  storeGet: (key: string) => unknown;
  storeSet: (key: string, value: unknown) => void;
};

type Registration = { id: string; setup: (api: ManagerApi) => void };

type Registry = {
  pending: Registration[];
  bridge: RegistryBridge | undefined;
  panels: Map<string, PanelSpec & { addon: string }>;
  tools: Map<string, ToolSpec & { addon: string }>;
  shortcuts: ShortcutSpec[];
  events: Map<string, Set<Listener>>;
  storyChange: Set<StoryListener>;
};

const KEY = '__WEB_CATALOG_MANAGER__';

function isRegistry(v: unknown): v is Registry {
  return typeof v === 'object' && v !== null && 'panels' in v && 'pending' in v;
}

function registry(): Registry {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (isRegistry(existing)) return existing;
  const created: Registry = {
    pending: [],
    bridge: undefined,
    panels: new Map(),
    tools: new Map(),
    shortcuts: [],
    events: new Map(),
    storyChange: new Set(),
  };
  Reflect.set(globalThis, KEY, created);
  return created;
}

function subscribe<T>(set: Set<T>, fn: T): () => void {
  set.add(fn);
  return () => {
    set.delete(fn);
  };
}

function apiFor(id: string, bridge: RegistryBridge): ManagerApi {
  const reg = registry();
  return {
    id,
    addPanel: (panel) => {
      reg.panels.set(panel.id, { ...panel, addon: id });
    },
    addTool: (tool) => {
      reg.tools.set(tool.id, { ...tool, addon: id });
    },
    addShortcut: (shortcut) => {
      reg.shortcuts.push(shortcut);
    },
    getContext: bridge.getContext,
    setGlobals: bridge.setGlobals,
    updateArgs: bridge.updateArgs,
    resetArgs: bridge.resetArgs,
    selectStory: bridge.selectStory,
    rerun: bridge.rerun,
    emit: bridge.emit,
    on: (event, handler) => {
      const set = reg.events.get(event) ?? new Set<Listener>();
      reg.events.set(event, set);
      return subscribe(set, handler);
    },
    onStoryChange: (fn) => subscribe(reg.storyChange, fn),
    refresh: bridge.refresh,
    store: {
      get: (key) => bridge.storeGet(`addon:${id}:${key}`),
      set: (key, value) => {
        bridge.storeSet(`addon:${id}:${key}`, value);
      },
    },
    notify: bridge.notify,
  };
}

function run(r: Registration, bridge: RegistryBridge): void {
  try {
    r.setup(apiFor(r.id, bridge));
  } catch (error) {
    console.error(`[web-catalog] addon "${r.id}" failed to register`, error);
  }
}

/** Registers an addon's manager half. Runs right away when the UI is already up. */
export function register(id: string, setup: (api: ManagerApi) => void): void {
  const reg = registry();
  if (reg.bridge === undefined) reg.pending.push({ id, setup });
  else run({ id, setup }, reg.bridge);
}

/** Called once by the manager's main module. */
export function startRegistry(bridge: RegistryBridge): void {
  const reg = registry();
  reg.bridge = bridge;
  const { pending } = reg;
  reg.pending = [];
  for (const r of pending) run(r, bridge);
}

const byOrder = (a: { order?: number }, b: { order?: number }): number =>
  (a.order ?? 100) - (b.order ?? 100);

export function visiblePanels(ctx: ManagerContext): (PanelSpec & { addon: string })[] {
  return [...registry().panels.values()].filter((p) => p.match?.(ctx) ?? true).toSorted(byOrder);
}

export function visibleTools(
  ctx: ManagerContext,
  area: 'start' | 'end',
): (ToolSpec & { addon: string })[] {
  return [...registry().tools.values()]
    .filter((t) => (t.area ?? 'start') === area && (t.match?.(ctx) ?? true))
    .toSorted(byOrder);
}

export function findShortcut(key: string): ShortcutSpec | undefined {
  const k = key.toLowerCase();
  return registry().shortcuts.find((s) => s.key.toLowerCase() === k);
}

export function dispatchAddonEvent(event: string, payload: unknown): void {
  for (const fn of registry().events.get(event) ?? []) {
    try {
      fn(payload);
    } catch (error) {
      console.error(`[web-catalog] addon listener for "${event}" failed`, error);
    }
  }
}

export function notifyStoryChange(ctx: ManagerContext): void {
  for (const fn of registry().storyChange) fn(ctx);
}

/**
 * Internal addon registry of the manager UI. The public, Storybook-shaped API (`addons.register`,
 * `addons.add`, hooks) is in `storybookApi.ts` and `hooks.ts`; built-in panels and tools use
 * `addPanel` / `addTool` here directly, with an `order` to place them.
 *
 * Kept on `globalThis` so that addons bundled against another copy of the package still land here.
 */
import type { ViewMode } from '../../shared/channel/channel';
import type {
  ArgTypes,
  Args,
  Globals,
  GlobalType,
  IndexEntry,
  Parameters,
} from '../../shared/types';
import type { ColorMode, ThemeVars } from '../../theming';
import type { ManagerConfig } from './managerConfig';
import type { SearchSource } from './search/searchSource';
import { matchShortcut, type KeyCollection, type KeyEventLike } from './settings/shortcut';
import { keysOf } from './settings/shortcuts';

export type { ManagerConfig } from './managerConfig';

/** Read-only snapshot of the manager state, for the built-in panels and tools. */
export type ManagerContext = {
  storyId: string | undefined;
  entry: IndexEntry | undefined;
  viewMode: ViewMode;
  args: Args;
  initialArgs: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
  /** Effective globals: the toolbar's values with the story's `globals` on top. */
  globals: Globals;
  /** Globals fixed by the story's `globals` (their toolbar items should be disabled). */
  storyGlobals: Globals;
  /** The toolbar's own values. */
  userGlobals: Globals;
  globalTypes: Record<string, GlobalType>;
};

export type Content = Node | string | null | undefined;

/**
 * A Preact element, which Soroe's own tools and panels return. Its type is not named here: addon authors' type
 * checks read this file, and they have no Preact (tests/manager/managerTypes.test.ts).
 */
export type OwnView = { type: unknown; props: object; key: unknown };

export type PanelSpec = {
  id: string;
  title: string | (() => Content);
  /** Lower comes first. Built-in panels use 10–50; addons get 100 in registration order. */
  order?: number;
  match?: (ctx: ManagerContext) => boolean;
  /** Hide the tab when `parameters[paramKey].disable` is true. */
  paramKey?: string;
  badge?: (ctx: ManagerContext) => number | string | undefined;
  status?: (ctx: ManagerContext) => 'running' | 'passed' | 'failed' | 'warning' | undefined;
  /**
   * Draws the panel. Returns the content to put in `el`. Returning the node already in `el`
   * keeps it (so a panel can update its DOM in place).
   */
  render: (ctx: ManagerContext, el: HTMLElement) => Content | OwnView;
};

export type ToolSpec = {
  id: string;
  order?: number;
  /** `start` after zoom/backgrounds/…, `end` next to the fullscreen / link buttons (TOOLEXTRA). */
  area?: 'start' | 'end';
  match?: (ctx: ManagerContext) => boolean;
  paramKey?: string;
  render: (ctx: ManagerContext) => Node | (Node | null)[] | OwnView | null;
};

export type ShortcutEntry = {
  id: string;
  label: string;
  keys: KeyCollection;
  run: () => void;
  /** Listed in the sidebar menu too. */
  showInMenu?: boolean | undefined;
};

type Listener = (...args: never[]) => void;

/** A choice for the previewed components on the settings pages. */
export type ComponentSetting = {
  label: string;
  /** Lower comes first; the project's `theme` menu has 100. */
  order?: number;
  /** What it changes and what not. */
  description: string;
  options: { value: string; title: string; lang?: string | undefined }[];
  /** The chosen option's `value`. */
  value: string | undefined;
  choose: (value: string) => void;
};

/** Who decides between light and dark for the UI, when an addon does (dark mode). */
export type UiMode = {
  /** The user's choice, if any. */
  chosen: () => ColorMode | undefined;
  /** The mode without one. */
  automatic: () => ColorMode;
  /** undefined goes back to automatic. */
  choose: (mode: ColorMode | undefined) => void;
  /** What the canvas is to show: the UI's mode, or its own. */
  canvas: () => { mode: ColorMode; theme: ThemeVars };
};

type Registry = {
  panels: Map<string, PanelSpec>;
  tools: Map<string, ToolSpec>;
  shortcuts: Map<string, ShortcutEntry>;
  events: Map<string, Set<Listener>>;
  /** Arguments of the latest dispatch of each event (`channel.last()`). */
  last: Map<string, unknown[]>;
  /** Theme choices of addons for the settings pages, by addon id. Read each time the page is drawn. */
  themeSettings: Map<string, () => ComponentSetting | undefined>;
  uiMode: UiMode | undefined;
  /** An addon's own way to search, in the search window. */
  searchSource?: SearchSource | undefined;
  /** Sends the colors of docs pages to the canvas: for an addon whose `uiMode.canvas()` changed. */
  sendCanvasColors: () => void;
  config: ManagerConfig;
  configListeners: Set<(config: ManagerConfig) => void>;
  /** Sends an event to the preview. Unset before the UI started. */
  send: ((event: string, args: unknown[]) => void) | undefined;
  /** Handles an event from the preview (core commands, then listeners). */
  receive: (event: string, args: unknown[]) => void;
  /** Redraws toolbar and panel. */
  refresh: () => void;
};

const KEY = '__SOROE_MANAGER__';

function isRegistry(v: unknown): v is Registry {
  return typeof v === 'object' && v !== null && 'panels' in v && 'shortcuts' in v;
}

export function registry(): Registry {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (isRegistry(existing)) return existing;
  const created: Registry = {
    panels: new Map(),
    tools: new Map(),
    shortcuts: new Map(),
    events: new Map(),
    last: new Map(),
    themeSettings: new Map(),
    uiMode: undefined,
    sendCanvasColors: () => undefined,
    config: {},
    configListeners: new Set(),
    send: undefined,
    receive: (event, args) => {
      dispatchEvent(event, args);
    },
    refresh: () => undefined,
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

export function addPanel(panel: PanelSpec): void {
  registry().panels.set(panel.id, panel);
}

export function addTool(tool: ToolSpec): void {
  registry().tools.set(tool.id, tool);
}

/** A theme choice for the components on the settings pages; undefined while there is nothing to choose. */
export function addThemeSetting(id: string, read: () => ComponentSetting | undefined): void {
  registry().themeSettings.set(id, read);
}

/** Adds a section with an addon's own results to the search window. The last one set counts. */
export function setSearchSource(source: SearchSource): void {
  registry().searchSource = source;
}

export function addShortcut(shortcut: ShortcutEntry): void {
  registry().shortcuts.set(shortcut.id, shortcut);
}

/** Listens to a channel event (from the preview, or one the manager itself emits). */
export function listen(event: string, handler: Listener): () => void {
  const reg = registry();
  const set = reg.events.get(event) ?? new Set<Listener>();
  reg.events.set(event, set);
  return subscribe(set, handler);
}

/** Sends an event to the preview (dropped before the UI started). */
export function send(event: string, args: unknown[]): void {
  registry().send?.(event, args);
}

/** Runs the manager-side listeners of an event. */
export function dispatchEvent(event: string, args: unknown[]): void {
  registry().last.set(event, args);
  registry()
    .events.get(event)
    ?.forEach((fn) => {
      try {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じく、リスナーの引数の型は送る側と受ける側の約束
        (fn as (...a: unknown[]) => void)(...args);
      } catch (error) {
        console.error(`[soroe] addon listener for "${event}" failed`, error);
      }
    });
}

/** Merges into the manager config (`addons.setConfig`). Applied right away when the UI is up. */
export function setConfig(patch: ManagerConfig): void {
  const reg = registry();
  const current: Record<string, unknown> = reg.config;
  // Addons often set the same options again on every render; only real changes redraw the UI.
  const changed = Object.entries(patch).some(
    ([key, value]) => JSON.stringify(value) !== JSON.stringify(current[key]),
  );
  if (!changed) return;
  reg.config = { ...reg.config, ...patch };
  reg.configListeners.forEach((fn) => {
    fn(reg.config);
  });
}

export function getConfig(): ManagerConfig {
  return registry().config;
}

export function onConfig(fn: (config: ManagerConfig) => void): () => void {
  return subscribe(registry().configListeners, fn);
}

function disabledBy(paramKey: string | undefined, ctx: ManagerContext): boolean {
  if (paramKey === undefined) return false;
  const value: unknown = ctx.parameters[paramKey];
  return typeof value === 'object' && value !== null && Reflect.get(value, 'disable') === true;
}

const byOrder = (a: { order?: number }, b: { order?: number }): number =>
  (a.order ?? 100) - (b.order ?? 100);

function safeMatch(
  spec: { id: string; match?: (ctx: ManagerContext) => boolean },
  ctx: ManagerContext,
): boolean {
  try {
    return spec.match?.(ctx) ?? true;
  } catch (error) {
    console.error(`[soroe] match() of "${spec.id}" failed`, error);
    return false;
  }
}

export function visiblePanels(ctx: ManagerContext): PanelSpec[] {
  return [...registry().panels.values()]
    .filter((p) => !disabledBy(p.paramKey, ctx) && safeMatch(p, ctx))
    .toSorted(byOrder);
}

export function visibleTools(ctx: ManagerContext, area: 'start' | 'end'): ToolSpec[] {
  return [...registry().tools.values()]
    .filter(
      (t) =>
        (t.area ?? 'start') === area &&
        registry().config.toolbar?.[t.id]?.hidden !== true &&
        !disabledBy(t.paramKey, ctx) &&
        safeMatch(t, ctx),
    )
    .toSorted(byOrder);
}

/** The registered shortcut (core or addon) the key event triggers. */
export function findShortcut(e: KeyEventLike): ShortcutEntry | undefined {
  return [...registry().shortcuts.values()].find((s) => matchShortcut(e, keysOf(s.id, s.keys)));
}

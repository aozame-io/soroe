/**
 * The public manager API, shaped like Storybook's `storybook/manager-api`:
 *
 *   addons.register('acme/notes', (api) => {
 *     addons.add('acme/notes/panel', {
 *       type: types.PANEL,
 *       title: 'Notes',
 *       paramKey: 'notes',
 *       render: ({ active }) => h('p', null, String(useParameter('notes', ''))),
 *     });
 *   });
 *
 * The one difference: `render` returns DOM (or a string) instead of React elements.
 */
import type { ArgTypes, Args, Globals, GlobalType, IndexEntry, Parameters } from '../../types';
import type { ViewMode } from '../channel';
import type { OpenInEditorPayload, OpenInEditorResult } from './openInEditor';
import {
  addPanel,
  addTool,
  getConfig,
  setConfig,
  type Content,
  type ManagerConfig,
  type ManagerContext,
} from './registry';
import type { KeyCollection } from './shortcut';
import type { StatusFilterApi } from './statuses';

/** Same values as Storybook's `types` (`Addon_TypesEnum`). */
export const types = {
  PANEL: 'panel',
  TOOL: 'tool',
  TOOLEXTRA: 'toolextra',
  experimental_PAGE: 'page',
} as const;

/** What `match` receives (Storybook's router `RenderData`). */
export type RenderData = {
  storyId: string | undefined;
  viewMode: ViewMode;
  /** `/story/<id>` or `/docs/<id>`. */
  path: string;
};

export type AddonRenderOptions = { active: boolean };

export type Addon_BaseType = {
  type: typeof types.PANEL | typeof types.TOOL | typeof types.TOOLEXTRA;
  /** Tab title (panels) or accessible name (tools). A function may return DOM, e.g. with a count. */
  title?: string | (() => Content);
  id?: string;
  /** Show the panel / tool only where this returns true. */
  match?: (data: RenderData) => boolean;
  /** Returns DOM nodes (or a string). Returning the node already shown keeps it in place. */
  render: (props: Partial<AddonRenderOptions>) => Content | (Node | null)[];
  /** Hide where `parameters[paramKey].disable` is true. */
  paramKey?: string;
  /** Hide where this is true for the story's parameters. */
  disabled?: boolean | ((parameters: Parameters) => boolean);
};

export type Addon_PageType = {
  type: typeof types.experimental_PAGE;
  id?: string;
  /** Path of the page, e.g. `/my-addon`. */
  url: string;
  title: string;
  render: () => Content;
};

export type Addon = Addon_BaseType | Addon_PageType;

export type StoryData = Pick<
  IndexEntry,
  'id' | 'type' | 'title' | 'name' | 'importPath' | 'tags'
> & {
  args: Args;
  initialArgs: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
};

export type Listener = (...args: never[]) => void;

/** Same shape as Storybook's channel. Events go to the preview and to manager listeners. */
export type Channel = {
  emit: (event: string, ...args: unknown[]) => void;
  on: (event: string, listener: Listener) => void;
  off: (event: string, listener: Listener) => void;
  once: (event: string, listener: Listener) => void;
  addListener: (event: string, listener: Listener) => void;
  removeListener: (event: string, listener: Listener) => void;
  /** Arguments of the latest event of that name, if any. */
  last: (event: string) => unknown[] | undefined;
};

export type AddonShortcut = {
  label: string;
  /** Storybook key collection, e.g. `['M']` or `['alt', 'M']`. */
  defaultShortcut: KeyCollection;
  actionName: string;
  showInMenu?: boolean;
  action: () => void;
};

export type Notification = {
  id: string;
  content: { headline: string; subHeadline?: string };
  duration?: number;
  onClear?: () => void;
};

type StateUpdate<S> = S | ((previous: S | undefined) => S);
/** The subset of Storybook's manager `API` that this UI implements. */
export type API = StatusFilterApi & {
  getCurrentStoryData: () => StoryData | undefined;
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- Storybook と同じ型。値の形は呼び出し側（アドオン）が知っている
  getCurrentParameter: <S = unknown>(key: string) => S | undefined;
  getData: (storyId: string) => IndexEntry | undefined;
  getUrlState: () => RenderData;
  getQueryParam: (key: string) => string | undefined;
  getGlobals: () => Globals;
  getStoryGlobals: () => Globals;
  getUserGlobals: () => Globals;
  getGlobalTypes: () => Record<string, GlobalType>;
  updateGlobals: (globals: Globals) => void;
  updateStoryArgs: (story: { id: string } | undefined, args: Args) => void;
  resetStoryArgs: (story: { id: string } | undefined, argNames?: string[]) => void;
  /** Goes to `/story/<id>`, `/docs/<id>` or an addon page's `url`. */
  navigate: (url: string) => void;
  /** By id, or by title and story name (`selectStory('Button', 'Primary')`). */
  selectStory: (idOrTitle?: string, name?: string) => void;
  emit: Channel['emit'];
  on: (event: string, listener: Listener) => () => void;
  off: Channel['off'];
  once: (event: string, listener: Listener) => () => void;
  getChannel: () => Channel;
  setAddonShortcut: (addonId: string, shortcut: AddonShortcut) => Promise<AddonShortcut>;
  /** Core bindings, with the user's changes from the shortcuts page. */
  getShortcutKeys: () => Record<string, KeyCollection>;
  /** Opens a file of the project in the editor (dev server only). */
  openInEditor: (payload: OpenInEditorPayload) => Promise<OpenInEditorResult>;
  changeSettingsTab: (tab: string) => void; // `about` or `shortcuts`
  closeSettings: () => void;
  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- Storybook と同じ型。値の形は呼び出し側（アドオン）が知っている
  getAddonState: <S = unknown>(addonId: string) => S | undefined;
  setAddonState: <S = unknown>(addonId: string, state: StateUpdate<S>) => Promise<S>;
  togglePanel: (toggle?: boolean) => void;
  getIsFullscreen: () => boolean;
  getIsPanelShown: () => boolean;
  getIsNavShown: () => boolean;
  togglePanelPosition: (position?: 'bottom' | 'right') => void;
  toggleNav: (toggle?: boolean) => void;
  toggleToolbar: (toggle?: boolean) => void;
  toggleFullscreen: (toggle?: boolean) => void;
  getSelectedPanel: () => string | undefined;
  setSelectedPanel: (panelId: string) => void;
  addNotification: (notification: Notification) => void;
  clearNotification: (id: string) => void;
  /** Same as `addons.setConfig()` (Storybook's older name, still used by addons). */
  setOptions: (options: ManagerConfig) => void;
  /** Redraws the toolbar and the panel (after state the hooks don't know about changed). */
  refresh: () => void;
};

type Store = {
  loaders: Map<string, (api: API) => void>;
  api: API | undefined;
  waiting: ((channel: Channel) => void)[];
};

const KEY = '__WEB_CATALOG_ADDONS__';

function isStore(v: unknown): v is Store {
  return typeof v === 'object' && v !== null && 'loaders' in v && 'waiting' in v;
}

function store(): Store {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (isStore(existing)) return existing;
  const created: Store = { loaders: new Map(), api: undefined, waiting: [] };
  Reflect.set(globalThis, KEY, created);
  return created;
}

/** The started API (undefined before the UI booted). */
export function currentApi(): API | undefined {
  return store().api;
}

function run(id: string, loader: (api: API) => void, api: API): void {
  try {
    loader(api);
  } catch (error) {
    console.error(`[web-catalog] addon "${id}" failed to register`, error);
  }
}

/** Called once by the manager's boot: runs every `addons.register` callback with the API. */
export function loadAddons(api: API): void {
  const s = store();
  s.api = api;
  for (const [id, loader] of s.loaders) run(id, loader, api);
  for (const resolve of s.waiting.splice(0)) resolve(api.getChannel());
}

export function routerData(ctx: Pick<ManagerContext, 'storyId' | 'viewMode'>): RenderData {
  return {
    storyId: ctx.storyId,
    viewMode: ctx.viewMode,
    path: `/${ctx.viewMode}/${ctx.storyId ?? ''}`,
  };
}

/** Set by hooks.ts: runs a render with the hook slot of the addon element. */
type SlotRunner = <T>(slot: string, fn: () => T) => T;
let slotRunner: SlotRunner | undefined;
export function setSlotRunner(runner: SlotRunner): void {
  slotRunner = runner;
}
function inSlot<T>(slot: string, fn: () => T): T {
  return slotRunner === undefined ? fn() : slotRunner(slot, fn);
}

function visible(addon: Addon_BaseType, ctx: ManagerContext): boolean {
  const disabled =
    typeof addon.disabled === 'function' ? addon.disabled(ctx.parameters) : addon.disabled === true;
  return !disabled && (addon.match?.(routerData(ctx)) ?? true);
}

function asNodes(out: Content | (Node | null)[]): Node | (Node | null)[] | null {
  if (out === undefined || out === null) return null;
  return typeof out === 'string' ? document.createTextNode(out) : out;
}

/** Set by pages.ts. */
let addPage: ((id: string, page: Addon_PageType) => void) | undefined;
export function setPageHandler(fn: (id: string, page: Addon_PageType) => void): void {
  addPage = fn;
}

function add(id: string, addon: Addon): void {
  if (addon.type === types.experimental_PAGE) {
    addPage?.(id, addon);
    return;
  }
  const common = {
    id,
    match: (ctx: ManagerContext) => visible(addon, ctx),
    ...(addon.paramKey === undefined ? {} : { paramKey: addon.paramKey }),
  };
  if (addon.type === types.PANEL) {
    addPanel({
      ...common,
      title: addon.title ?? id,
      render: () => {
        const out = inSlot(id, () => addon.render({ active: true }));
        return Array.isArray(out) ? (out.find((n) => n !== null) ?? null) : out;
      },
    });
    return;
  }
  addTool({
    ...common,
    area: addon.type === types.TOOLEXTRA ? 'end' : 'start',
    render: () => asNodes(inSlot(id, () => addon.render({}))),
  });
}

function register(id: string, loader: (api: API) => void): void {
  const s = store();
  if (s.loaders.has(id)) console.warn(`[web-catalog] ${id} was loaded twice`);
  s.loaders.set(id, loader);
  if (s.api !== undefined) run(id, loader, s.api);
}

function getChannel(): Channel {
  const { api } = store();
  if (api === undefined)
    throw new Error('addons.getChannel() is only available once the UI started.');
  return api.getChannel();
}

/** Same members as Storybook's `addons` (manager side). */
export const addons = {
  register,
  add,
  setConfig: (config: ManagerConfig): void => {
    setConfig(config);
  },
  getConfig: (): ManagerConfig => getConfig(),
  getChannel,
  ready: (): Promise<Channel> =>
    new Promise((resolve) => {
      const s = store();
      if (s.api === undefined) s.waiting.push(resolve);
      else resolve(s.api.getChannel());
    }),
};

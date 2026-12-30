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
import type { Parameters } from '../../shared/types';
import type { API, Channel, RenderData } from './apiTypes';
import {
  addPanel,
  addTool,
  getConfig,
  setConfig,
  type Content,
  type ManagerConfig,
  type ManagerContext,
} from './registry';
import { routerData } from './routerData';

/** Same values as Storybook's `types` (`Addon_TypesEnum`). */
export const types = {
  PANEL: 'panel',
  TOOL: 'tool',
  TOOLEXTRA: 'toolextra',
  experimental_PAGE: 'page',
} as const;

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

type Store = {
  loaders: Map<string, (api: API) => void>;
  api: API | undefined;
  waiting: ((channel: Channel) => void)[];
};

const KEY = '__SOROE_ADDONS__';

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
    console.error(`[soroe] addon "${id}" failed to register`, error);
  }
}

/** Called once by the manager's boot: runs every `addons.register` callback with the API. */
export function loadAddons(api: API): void {
  const s = store();
  s.api = api;
  s.loaders.forEach((loader, id) => {
    run(id, loader, api);
  });
  s.waiting.splice(0).forEach((resolve) => {
    resolve(api.getChannel());
  });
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
  if (s.loaders.has(id)) console.warn(`[soroe] ${id} was loaded twice`);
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

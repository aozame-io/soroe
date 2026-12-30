/** The types of the manager `API` that addons get (storybookApi.ts), as in Storybook. */
import type { ViewMode } from '../../shared/channel/channel';
import type {
  ArgTypes,
  Args,
  Globals,
  GlobalType,
  IndexEntry,
  Parameters,
} from '../../shared/types';
import type { OpenInEditorPayload, OpenInEditorResult } from './openInEditor';
import type { ManagerConfig } from './registry';
import type { KeyCollection } from './settings/shortcut';
import type { StatusFilterApi } from './sidebar/statuses';

/** What `match` receives (Storybook's router `RenderData`). */
export type RenderData = {
  storyId: string | undefined;
  viewMode: ViewMode;
  /** `/story/<id>` or `/docs/<id>`. */
  path: string;
};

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
  clearStatuses: () => void;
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

/** Manager state, persisted UI preferences and constants. */
import { isRecord, stringArray, stringOr } from '../../guards';
import type { ArgType, Args, Globals, GlobalType, StoryIndex } from '../../types';
import type { A11yMode, A11yViolation, PlayStatus, PlayStep, ViewMode } from '../channel';

type ManagerConfig = { title: string; dev: boolean; version: string };

/** Written by the server into `<script type="application/json" id="wc-config">`. */
function readConfig(): ManagerConfig {
  const raw = document.querySelector('#wc-config')?.textContent ?? '';
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const c = isRecord(parsed) ? parsed : {};
  return {
    title: stringOr(c['title'], 'Web Catalog'),
    dev: c['dev'] === true,
    version: stringOr(c['version'], ''),
  };
}

export const config = readConfig();

export type ActionLog = { name: string; args: unknown[]; time: number; count: number };

export const PANEL_TABS = ['controls', 'actions', 'interactions', 'a11y', 'code'] as const;
export type PanelTab = (typeof PANEL_TABS)[number];

/** localStorage wrapper. Values are read back as `unknown` and narrowed by the caller. */
export const store = {
  get: (k: string): unknown => {
    try {
      const v = localStorage.getItem(`wc:${k}`);
      return v === null ? undefined : (JSON.parse(v) as unknown);
    } catch {
      return undefined;
    }
  },
  set: (k: string, v: unknown): void => {
    try {
      localStorage.setItem(`wc:${k}`, JSON.stringify(v));
    } catch {
      // Storage is full or disabled (private mode): preferences just won't persist.
    }
  },
};

function storedBoolean(k: string, fallback: boolean): boolean {
  const v = store.get(k);
  return typeof v === 'boolean' ? v : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.find((o) => o === value) ?? fallback;
}

export type State = {
  index: StoryIndex;
  selectedId: string | undefined;
  viewMode: ViewMode;
  args: Args;
  initialArgs: Args;
  argTypes: Record<string, ArgType>;
  parameters: Record<string, unknown>;
  source: string | undefined;
  globals: Globals;
  /** The preview's initial globals: the URL only keeps what differs from them. */
  initialGlobals: Globals;
  /** Globals fixed by the current story (`globals` on meta / story). They win over `globals`. */
  storyGlobals: Globals;
  globalTypes: Record<string, GlobalType>;
  actions: ActionLog[];
  play: { status: PlayStatus; steps: PlayStep[]; error?: string | undefined } | undefined;
  a11y: { mode: A11yMode; violations: A11yViolation[] } | undefined;
  error: { message: string; stack?: string | undefined } | undefined;
  renderMs: number | undefined;
  query: string;
  expanded: Set<string>;
  panelTab: PanelTab;
  panelOpen: boolean;
  sidebarOpen: boolean;
  toolbarOpen: boolean;
  panelPosition: 'bottom' | 'right';
  fullscreen: boolean;
  zoom: number;
  previewReady: boolean;
  urlArgs: Args | undefined;
};

export const state: State = {
  index: { v: 5, entries: {} },
  selectedId: undefined,
  viewMode: 'story',
  args: {},
  initialArgs: {},
  argTypes: {},
  parameters: {},
  source: undefined,
  globals: {},
  initialGlobals: {},
  storyGlobals: {},
  globalTypes: {},
  actions: [],
  play: undefined,
  a11y: undefined,
  error: undefined,
  renderMs: undefined,
  query: '',
  expanded: new Set(stringArray(store.get('expanded'))),
  panelTab: oneOf(store.get('panelTab'), PANEL_TABS, 'controls'),
  panelOpen: storedBoolean('panelOpen', true),
  sidebarOpen: storedBoolean('sidebarOpen', true),
  toolbarOpen: storedBoolean('toolbarOpen', true),
  panelPosition: oneOf(store.get('panelPosition'), ['bottom', 'right'], 'bottom'),
  fullscreen: false,
  zoom: 1,
  previewReady: false,
  urlArgs: undefined,
};

/** The value the story actually sees, and whether the story fixed it (toolbar shows it locked). */
export function globalOf(key: string): { value: unknown; locked: boolean } {
  const locked = Object.hasOwn(state.storyGlobals, key);
  return { value: locked ? state.storyGlobals[key] : state.globals[key], locked };
}

/** Args that differ from the story's initial args (functions excluded): what goes into the URL. */
export function diffArgs(): Args {
  return Object.fromEntries(
    Object.entries(state.args).filter(
      ([k, v]) =>
        !(isRecord(v) && '__fn' in v) && JSON.stringify(v) !== JSON.stringify(state.initialArgs[k]),
    ),
  );
}

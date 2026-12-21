/** Manager state, persisted UI preferences and constants. */
import { isRecord, stringArray, stringOr } from '../../guards';
import type { ArgType, Args, Globals, GlobalType, StoryIndex } from '../../types';
import type {
  A11yMode,
  A11yViolation,
  PlayStatus,
  PlayStep,
  StorySource,
  ViewMode,
} from '../channel';

type ManagerConfig = {
  title: string;
  dev: boolean;
  version: string;
  /** `features` from the config: `false` turns a built-in feature off. */
  features: Record<string, boolean>;
};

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
    features: isRecord(c['features'])
      ? Object.fromEntries(
          Object.entries(c['features']).filter(
            (e): e is [string, boolean] => typeof e[1] === 'boolean',
          ),
        )
      : {},
  };
}

export const config = readConfig();

export type Viewport = { name: string; size?: { w: number; h: number } };

export const VIEWPORTS: Record<string, Viewport> = {
  responsive: { name: 'Responsive' },
  mobile1: { name: 'Small mobile', size: { w: 320, h: 568 } },
  mobile2: { name: 'Large mobile', size: { w: 414, h: 896 } },
  tablet: { name: 'Tablet', size: { w: 834, h: 1112 } },
  desktop: { name: 'Desktop', size: { w: 1280, h: 800 } },
};

export type Background = { name: string; value: string };

const DEFAULT_BACKGROUNDS: Background[] = [
  { name: 'light', value: '#ffffff' },
  { name: 'dark', value: '#1b1c1f' },
  { name: 'gray', value: '#f3f4f6' },
];

export type ActionLog = { name: string; args: unknown[]; time: number; count: number };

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

export type State = {
  index: StoryIndex;
  selectedId: string | undefined;
  viewMode: ViewMode;
  args: Args;
  initialArgs: Args;
  argTypes: Record<string, ArgType>;
  parameters: Record<string, unknown>;
  source: StorySource | undefined;
  globals: Globals;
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
  /** Id of the panel the user picked last (kept even while a story hides that panel). */
  panelTab: string;
  /** Id of the panel actually shown: `panelTab`, or the first visible one when it is hidden. */
  activePanel: string | undefined;
  panelOpen: boolean;
  sidebarOpen: boolean;
  fullscreen: boolean;
  viewport: string;
  rotated: boolean;
  zoom: number;
  previewReady: boolean;
  urlArgs: Args | undefined;
  /** URL of the addon page shown instead of the canvas (`types.experimental_PAGE`). */
  page: string | undefined;
};

export const state: State = {
  index: { v: 1, entries: {} },
  selectedId: undefined,
  viewMode: 'story',
  args: {},
  initialArgs: {},
  argTypes: {},
  parameters: {},
  source: undefined,
  globals: {},
  storyGlobals: {},
  globalTypes: {},
  actions: [],
  play: undefined,
  a11y: undefined,
  error: undefined,
  renderMs: undefined,
  query: '',
  expanded: new Set(stringArray(store.get('expanded'))),
  panelTab: stringOr(store.get('panelTab'), 'controls'),
  activePanel: undefined,
  panelOpen: storedBoolean('panelOpen', true),
  sidebarOpen: storedBoolean('sidebarOpen', true),
  fullscreen: false,
  viewport: stringOr(store.get('viewport'), 'responsive'),
  rotated: storedBoolean('rotated', false),
  zoom: 1,
  previewReady: false,
  urlArgs: undefined,
  page: undefined,
};

/** The value the story actually sees, and whether the story fixed it (toolbar shows it locked). */
/** Tooltip of a toolbar item whose global the story fixed with `globals`. */
export const LOCKED = 'Set by this story (globals)';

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

export function backgroundsOf(parameters: Record<string, unknown>): Background[] {
  const bg = parameters['backgrounds'];
  const values = isRecord(bg) ? bg['values'] : undefined;
  if (!Array.isArray(values)) return DEFAULT_BACKGROUNDS;
  return values.flatMap((v: unknown) =>
    isRecord(v) && typeof v['name'] === 'string' && typeof v['value'] === 'string'
      ? [{ name: v['name'], value: v['value'] }]
      : [],
  );
}

/** Whether a built-in feature is on (Storybook's `features` in main.ts; everything defaults to on). */
export function feature(name: string): boolean {
  return config.features[name] !== false;
}

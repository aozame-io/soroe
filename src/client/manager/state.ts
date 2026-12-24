import { argsDelta } from '../../csf/urlArgs';
/** Manager state, persisted UI preferences and constants. */
import { isRecord, stringArray, stringOr } from '../../guards';
import { toShare, type ShareConfig } from '../../options/share';
import type { StatusValue } from '../../status/statusStore';
import type { ArgType, Args, Globals, GlobalType, StoryIndex } from '../../types';
import type {
  A11yMode,
  A11yResults,
  PlayStatus,
  PlayStep,
  Reveal,
  StorySource,
  ViewMode,
} from '../channel';
import type { StatusSelection } from './sidebar/statuses';
import { store } from './store';

type ManagerConfig = {
  title: string;
  dev: boolean;
  version: string;
  /** `features` from the config: `false` turns a built-in feature off. */
  features: Record<string, boolean>;
  /** `tags` from the config (Storybook's tag options), unchecked. */
  tags: Record<string, unknown>;
  /** Storybook's `docs.docsMode` / `--docs`: the sidebar lists docs pages only. */
  docsMode: boolean;
  /** Dev server only: allows this page to send to it. */
  wsToken: string | undefined;
  /** The build has a list of the stories that a branch changed (`--review`). */
  review: boolean;
  /** The lists of the catalogs of `compare` that have one of their own (id to file). The others show the first one's. */
  reviews: Record<string, string>;
  /** An addon listens to the channel in the dev server. */
  serverChannel: boolean;
  /** Where the catalog is and what its links show (`share`): a build with a page for each story. */
  share: ShareConfig | undefined;
};

/** Written by the server into `<script type="application/json" id="soroe-config">`. */
function readConfig(): ManagerConfig {
  const raw = document.querySelector('#soroe-config')?.textContent ?? '';
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const c = isRecord(parsed) ? parsed : {};
  return {
    title: stringOr(c['title'], 'Soroe'),
    dev: c['dev'] === true,
    version: stringOr(c['version'], ''),
    features: isRecord(c['features'])
      ? Object.fromEntries(
          Object.entries(c['features']).filter(
            (e): e is [string, boolean] => typeof e[1] === 'boolean',
          ),
        )
      : {},
    tags: isRecord(c['tags']) ? c['tags'] : {},
    docsMode: c['docsMode'] === true,
    wsToken: stringOr(c['wsToken']),
    review: c['review'] === true,
    reviews: Object.fromEntries(
      Object.entries(isRecord(c['reviews']) ? c['reviews'] : {}).filter(
        (e): e is [string, string] => typeof e[1] === 'string',
      ),
    ),
    serverChannel: c['serverChannel'] === true,
    share: toShare(c['share']),
  };
}

export const config = readConfig();

export { store } from './store';

export type ActionLog = {
  /** Tells a line of the log from the others. */
  id: number;
  name: string;
  args: unknown[];
  time: number;
  count: number;
};

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.find((o) => o === value) ?? fallback;
}

function storedBoolean(k: string, fallback: boolean): boolean {
  const v = store.get(k);
  return typeof v === 'boolean' ? v : fallback;
}

/** How a story is shown beside its earlier version (./compare.ts). */
export type CompareView = 'slider' | 'side' | 'diff';
export const COMPARE_VIEWS: readonly CompareView[] = ['slider', 'side', 'diff'];

export type State = {
  index: StoryIndex;
  /** Whether the index has come: until then an empty sidebar does not mean that there are no stories. */
  indexLoaded: boolean;
  selectedId: string | undefined;
  viewMode: ViewMode;
  args: Args;
  initialArgs: Args;
  argTypes: Record<string, ArgType>;
  parameters: Record<string, unknown>;
  source: StorySource | undefined;
  globals: Globals;
  /** The preview's initial globals: the URL only keeps what differs from them. */
  initialGlobals: Globals;
  /** Globals fixed by the current story (`globals` on meta / story). They win over `globals`. */
  storyGlobals: Globals;
  globalTypes: Record<string, GlobalType>;
  /** The components' languages the project declared for the i18n addons: code to name. */
  locales: Record<string, string>;
  actions: ActionLog[];
  play: { status: PlayStatus; steps: PlayStep[]; error?: string | undefined } | undefined;
  a11y: ({ mode: A11yMode } & A11yResults) | undefined;
  /** The story was chosen, and has not said yet what it has: args, a play function, its code. */
  awaited: boolean;
  error: { message: string; stack?: string | undefined } | undefined;
  renderMs: number | undefined;
  query: string;
  /** What to show on the docs page that is opened next, from a search result. */
  reveal: Reveal | undefined;
  expanded: Set<string>;
  /** Id of the panel the user picked last (kept even while a story hides that panel). */
  panelTab: string;
  /** Id of the panel actually shown: `panelTab`, or the first visible one when it is hidden. */
  activePanel: string | undefined;
  panelOpen: boolean;
  sidebarOpen: boolean;
  /** Whether a story's play function runs when the story opens. */
  autoplay: boolean;
  toolbarOpen: boolean;
  panelPosition: 'bottom' | 'right';
  fullscreen: boolean;
  zoom: number;
  previewReady: boolean;
  /** Comparing with the catalog of the config's `compare` (`compare=` in the URL). */
  compare: CompareView | undefined;
  /** Which of the config's catalogs, by id (`compareWith=` in the URL). The first one when it names none. */
  compareWith: string | undefined;
  urlArgs: Args | undefined;
  /** URL of the addon page shown instead of the canvas (`types.experimental_PAGE`). */
  page: string | undefined;
  /** Sidebar tag filters: tags (or `_docs` / `_play` / `_test`) to include and to exclude. */
  tagFilters: { included: string[]; excluded: string[] };
  /** Status filters (`statuses=` in the URL). */
  statusFilters: StatusSelection;
  /** Statuses picked with the error and warning buttons (not in the URL). */
  testFilters: Set<StatusValue>;
};

export const state: State = {
  index: { v: 5, entries: {} },
  indexLoaded: false,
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
  locales: {},
  actions: [],
  play: undefined,
  a11y: undefined,
  awaited: false,
  error: undefined,
  renderMs: undefined,
  query: '',
  reveal: undefined,
  expanded: new Set(stringArray(store.get('expanded'))),
  panelTab: stringOr(store.get('panelTab'), 'controls'),
  activePanel: undefined,
  panelOpen: storedBoolean('panelOpen', true),
  sidebarOpen: storedBoolean('sidebarOpen', true),
  autoplay: storedBoolean('autoplay', true),
  toolbarOpen: storedBoolean('toolbarOpen', true),
  panelPosition: oneOf(store.get('panelPosition'), ['bottom', 'right'], 'bottom'),
  fullscreen: false,
  zoom: 1,
  previewReady: false,
  compare: undefined,
  compareWith: undefined,
  urlArgs: undefined,
  page: undefined,
  tagFilters: { included: [], excluded: [] },
  statusFilters: { included: [], excluded: [] },
  testFilters: new Set(),
};

/** The page with many components (./grid.ts); the path of a group follows. */
export const GRID_PATH = '/grid/';

export const isGrid = (page: string | undefined): boolean => page?.startsWith(GRID_PATH) === true;

/** The value the story actually sees, and whether the story fixed it (toolbar shows it locked). */
export function globalOf(key: string): { value: unknown; locked: boolean } {
  // On the grid each story keeps its own
  const locked = !isGrid(state.page) && Object.hasOwn(state.storyGlobals, key);
  return { value: locked ? state.storyGlobals[key] : state.globals[key], locked };
}

/** What the user changed from the story's own args (functions excluded), for the preview to apply again. */
export function diffArgs(): Args {
  return Object.fromEntries(
    Object.entries(argsDelta(state.initialArgs, state.args)).filter(
      ([, v]) => !(isRecord(v) && '__fn' in v),
    ),
  );
}

/** Whether a built-in feature is on (Storybook's `features` in main.ts; everything defaults to on). */
export function feature(name: string): boolean {
  return config.features[name] !== false;
}

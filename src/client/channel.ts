/** postMessage protocol between the manager (parent) and preview (iframe). Both are served from one origin. */
import { isRecord } from '../guards';
import type { ColorMode, ThemeVars } from '../theming';
import type { ArgTypes, Args, Globals, GlobalType, Parameters } from '../types';
import type { Locale } from './i18n';

const CHANNEL = 'soroe';

export type ViewMode = 'story' | 'docs';

/** What a story is shown with on top of its own args. */
export type Overrides = {
  /** From the page around an embedded story (`storyFrame()`): each takes the place of the story's own. */
  given?: Args;
  /** What the user changed (`argsDelta`). */
  args?: Args;
  /** Args from the URL, not yet in the types of the story's args. */
  urlArgs?: Args;
  /** `false`: the story opens as it is before its play function, which waits for the user. */
  autoplay?: boolean;
};

/** Words found by the search on docs page `id`, under a heading or a prop's name (or neither). */
export type Reveal = { id: string; words: string[]; under: string };

export type ToPreview =
  | (Overrides & {
      type: 'selectStory';
      id: string;
      viewMode: ViewMode;
      globals?: Globals;
      /** The language of the UI, for the texts of docs pages (default English). */
      locale?: Locale;
      /** Light or dark, as the UI is, for docs pages without a theme of their own (default light). */
      colorMode?: ColorMode;
      /** The theme of the UI in that mode, when the project gave one for each, for the same pages. */
      colorTheme?: ThemeVars;
      reveal?: Reveal;
    })
  | { type: 'updateArgs'; args: Args }
  | { type: 'resetArgs'; keys?: string[] }
  | { type: 'setGlobals'; globals: Globals }
  /** The UI was switched to light or dark, or got another theme (`theme`: of a pair, for docs pages). */
  | { type: 'setColorMode'; mode: ColorMode; theme?: ThemeVars }
  | { type: 'rerun'; autoplay?: boolean }
  /** The dev server has a new index. */
  | { type: 'indexChanged' }
  /** Interactions debugger: go to start / back one / next one / to the end / to interaction `index`. */
  | { type: 'playControl'; action: 'start' | 'back' | 'next' | 'end' | 'goto'; index?: number }
  /** Accessibility checks only run while the Accessibility tab is open (or in `soroe test`). */
  | { type: 'setA11y'; enabled: boolean }
  | AddonEvent;

/** Free-form event between addon halves (manager ⇄ preview). */
type AddonEvent = { type: 'addonEvent'; event: string; args: unknown[] };

export type PlayStatus = 'running' | 'paused' | 'passed' | 'failed';

export type PlayStep = {
  label: string;
  /** `pending`: not reached yet while the debugger is paused. */
  status: Exclude<PlayStatus, 'paused'> | 'pending';
  /** Nesting level (an interaction inside a `step`). */
  depth?: number;
  ms?: number;
  error?: string;
};

/** One axe-core rule with the elements it was about, trimmed to what the A11y panel shows. */
export type A11yViolation = {
  id: string;
  impact: string;
  help: string;
  helpUrl: string;
  nodes: { target: string; html: string }[];
};

export type A11yResults = {
  violations: A11yViolation[];
  passes: A11yViolation[];
  /** axe could not decide. */
  incomplete: A11yViolation[];
};

/** Snippet for the Code panel. */
export type StorySource = { code: string; language: string };

export type A11yMode = 'error' | 'todo' | 'off';

export type ToManager =
  | {
      type: 'previewReady';
      globalTypes: Record<string, GlobalType>;
      initialGlobals: Globals;
      /** The i18n addons' locales: code to name. */
      locales?: Record<string, string>;
    }
  /**
   * Something failed before the preview could start: from the page itself (src/build/iframe.ts), as
   * the preview's own script may be what did not come.
   */
  | { type: 'previewFailed'; message: string }
  /** Story modules were hot-updated: send the current selection again. */
  | { type: 'storiesUpdated' }
  | {
      type: 'storyPrepared';
      id: string;
      args: Args;
      initialArgs: Args;
      argTypes: ArgTypes;
      parameters: Parameters;
      /** `globals` set by the meta / story: shown locked in the toolbar. */
      storyGlobals: Globals;
      source?: StorySource;
    }
  | { type: 'storyRendered'; id: string; ms: number }
  | { type: 'storyError'; id: string; message: string; stack?: string }
  /**
   * `ms`: the whole page with its stories, without loading its code (as for a story). `parameters`: the
   * project's and those of the page's component, for the toolbar; a composed catalog of an older version
   * sends none.
   */
  | { type: 'docsRendered'; id: string; ms: number; parameters?: Parameters }
  /** `limit` and `keep` are what `configureActions` set (`keep`: `clearOnStoryChange: false`). */
  | {
      type: 'action';
      id: string;
      name: string;
      args: unknown[];
      time: number;
      limit?: number;
      keep?: true;
    }
  | {
      type: 'playStatus';
      id: string;
      status: PlayStatus;
      steps: PlayStep[];
      error?: string;
      stack?: string | undefined;
    }
  /** With `argTypes` when the project translates their descriptions (`parameters.docs.translate`). */
  | { type: 'argsUpdated'; id: string; args: Args; source?: StorySource; argTypes?: ArgTypes }
  | { type: 'navigate'; id: string }
  | {
      type: 'shortcut';
      key: string;
      code?: string;
      shift: boolean;
      alt: boolean;
      meta: boolean;
    }
  | ({ type: 'a11yResults'; id: string; mode: A11yMode } & A11yResults)
  | AddonEvent;

const TO_PREVIEW = new Set([
  'selectStory',
  'updateArgs',
  'resetArgs',
  'setGlobals',
  'setColorMode',
  'rerun',
  'indexChanged',
  'addonEvent',
  'playControl',
  'setA11y',
]);
const TO_MANAGER = new Set([
  'previewReady',
  'previewFailed',
  'storiesUpdated',
  'storyPrepared',
  'storyRendered',
  'storyError',
  'docsRendered',
  'action',
  'playStatus',
  'argsUpdated',
  'navigate',
  'shortcut',
  'a11yResults',
  'addonEvent',
]);

function isChannelMessage(data: unknown, types: Set<string>): boolean {
  return (
    isRecord(data) &&
    data[CHANNEL] === true &&
    typeof data['type'] === 'string' &&
    types.has(data['type'])
  );
}

/** Messages come only from our own manager/preview on the same origin (checked in `listen`). */
function isToPreview(data: unknown): data is ToPreview {
  return isChannelMessage(data, TO_PREVIEW);
}

function isToManager(data: unknown): data is ToManager {
  return isChannelMessage(data, TO_MANAGER);
}

export function send(target: Window, msg: ToPreview | ToManager): void {
  target.postMessage({ [CHANNEL]: true, ...msg }, globalThis.location.origin);
}

function listenFor<T>(
  guard: (data: unknown) => data is T,
  handler: (msg: T, ev: MessageEvent) => void,
): () => void {
  const fn = (ev: MessageEvent) => {
    if (ev.origin !== globalThis.location.origin) return;
    const data: unknown = ev.data;
    if (guard(data)) handler(data, ev);
  };
  globalThis.addEventListener('message', fn);
  return () => globalThis.removeEventListener('message', fn);
}

export function listenToManager(handler: (msg: ToPreview, ev: MessageEvent) => void): () => void {
  return listenFor(isToPreview, handler);
}

export function listenToPreview(handler: (msg: ToManager, ev: MessageEvent) => void): () => void {
  return listenFor(isToManager, handler);
}

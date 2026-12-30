/** postMessage protocol between the manager (parent) and preview (iframe). Both are served from one origin. */
import type { ColorMode, ThemeVars } from '../../theming';
import type { LightShade } from '../../ui/common/lightShade';
import { isRecord } from '../guards';
import type { Locale } from '../model/locale';
import { read } from '../model/read';
import type { ArgTypes, Args, Globals, GlobalType, Parameters } from '../types';
import { ToManagerModel, ToPreviewModel } from './channelModel';
import type { WrittenCode } from './writtenCode';

const CHANNEL = 'soroe';

export type ViewMode = 'story' | 'docs';

/** What a story is shown with on top of its own args. */
export type Overrides = {
  /** From the page around an embedded story (`storyFrame()`): each takes the place of the story's own. */
  given?: Args | undefined;
  /** What the user changed (`argsDelta`). */
  args?: Args | undefined;
  /** Args from the URL, not yet in the types of the story's args. */
  urlArgs?: Args | undefined;
  /** What the user wrote for function args, by the arg. Never from the URL: it runs. */
  code?: Readonly<Record<string, string>> | undefined;
  /** `false`: the story opens as it is before its play function, which waits for the user. */
  autoplay?: boolean | undefined;
  /** What the reader wrote in the Code tab, in the place of the story's own code. Never from the URL. */
  storyCode?: string | undefined;
};

/** Words found by the search on docs page `id`, under a heading or a prop's name (or neither). */
export type Reveal = { id: string; words: string[]; under: string };

export type ToPreview =
  | (Overrides & {
      type: 'selectStory';
      id: string;
      viewMode: ViewMode;
      globals?: Globals | undefined;
      /** The language of the UI, for the texts of docs pages (default English). */
      locale?: Locale | undefined;
      /** Light or dark, as the UI is, for docs pages without a theme of their own (default light). */
      colorMode?: ColorMode | undefined;
      /** The light shade the user chose (default off-white). */
      colorShade?: LightShade | undefined;
      /** The theme of the UI in that mode, when the project gave one for each, for the same pages. */
      colorTheme?: ThemeVars | undefined;
      reveal?: Reveal | undefined;
    })
  | { type: 'updateArgs'; args: Args }
  /** The code that the user wrote for a function arg. */
  | { type: 'setCode'; arg: string; code: string }
  | { type: 'resetArgs'; keys?: string[] | undefined }
  /** The reader edited the code of story `id` in the Code tab; without `code`, the story's own is back. */
  | { type: 'editCode'; id: string; code?: string | undefined }
  | { type: 'setGlobals'; globals: Globals }
  /** The UI was switched to light or dark, or got another theme (`theme`: of a pair, for docs pages). */
  | {
      type: 'setColorMode';
      mode: ColorMode;
      shade?: LightShade | undefined;
      theme?: ThemeVars | undefined;
    }
  | { type: 'rerun'; autoplay?: boolean | undefined }
  /** The dev server has a new index. */
  | { type: 'indexChanged' }
  /** Interactions debugger: go to start / back one / next one / to the end / to interaction `index`. */
  | {
      type: 'playControl';
      action: 'start' | 'back' | 'next' | 'end' | 'goto';
      index?: number | undefined;
    }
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
  depth?: number | undefined;
  ms?: number | undefined;
  error?: string | undefined;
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

/** Snippet for the Code panel. `editable`: the preview can draw what the reader makes of it. */
export type StorySource = { code: string; language: string; editable?: boolean | undefined };

export type A11yMode = 'error' | 'todo' | 'off';

export type ToManager =
  | {
      type: 'previewReady';
      globalTypes: Record<string, GlobalType>;
      initialGlobals: Globals;
      /** The i18n addons' locales: code to name. */
      locales?: Record<string, string> | undefined;
      /** The project's own, for a page that shows no story. */
      parameters?: Record<string, unknown> | undefined;
    }
  /**
   * Something failed before the preview could start: from the page itself (src/server/build/iframe.ts), as
   * the preview's own script may be what did not come.
   */
  | { type: 'previewFailed'; message: string }
  /** Story modules were hot-updated: send the current selection again. */
  | { type: 'storiesUpdated' }
  | {
      type: 'storyPrepared';
      id: string;
      args: Args;
      code?: Record<string, WrittenCode> | undefined;
      initialArgs: Args;
      argTypes: ArgTypes;
      parameters: Parameters;
      /** `globals` set by the meta / story: shown locked in the toolbar. */
      storyGlobals: Globals;
      source?: StorySource | undefined;
    }
  /** The code written in the Code tab was taken, or `error` says why not (the story stays as it was). */
  | { type: 'codeChecked'; id: string; error?: string | undefined }
  | { type: 'storyRendered'; id: string; ms: number }
  | { type: 'storyError'; id: string; message: string; stack?: string | undefined }
  /**
   * `ms`: the whole page with its stories, without loading its code (as for a story). `parameters`: the
   * project's and those of the page's component, for the toolbar; a composed catalog of an older version
   * sends none.
   */
  | { type: 'docsRendered'; id: string; ms: number; parameters?: Parameters | undefined }
  /** `limit` and `keep` are what `configureActions` set (`keep`: `clearOnStoryChange: false`). */
  | {
      type: 'action';
      id: string;
      name: string;
      args: unknown[];
      time: number;
      limit?: number | undefined;
      keep?: true | undefined;
    }
  | {
      type: 'playStatus';
      id: string;
      status: PlayStatus;
      steps: PlayStep[];
      error?: string | undefined;
      stack?: string | undefined;
    }
  /** With `argTypes` when the project translates their descriptions (`parameters.docs.translate`). */
  | {
      type: 'argsUpdated';
      id: string;
      args: Args;
      /** What was written for function args: not in `args`, whose values may come from a URL. */
      code?: Record<string, WrittenCode> | undefined;
      source?: StorySource | undefined;
      argTypes?: ArgTypes | undefined;
    }
  | { type: 'navigate'; id: string }
  | {
      type: 'shortcut';
      key: string;
      code?: string | undefined;
      shift: boolean;
      alt: boolean;
      meta: boolean;
    }
  | ({ type: 'a11yResults'; id: string; mode: A11yMode } & A11yResults)
  | AddonEvent;

export function send(target: Window, msg: ToPreview | ToManager): void {
  target.postMessage({ [CHANNEL]: true, ...msg }, globalThis.location.origin);
}

/** Messages come only from our own manager / preview, on the same origin. */
function listenFor<T>(
  readMessage: (data: unknown) => T | undefined,
  handler: (msg: T, ev: MessageEvent) => void,
): () => void {
  const fn = (ev: MessageEvent) => {
    if (ev.origin !== globalThis.location.origin) return;
    const data: unknown = ev.data;
    // The page gets messages of others too: the browser's extensions, the stories themselves
    if (!isRecord(data) || data[CHANNEL] !== true) return;
    const msg = readMessage(data);
    if (msg !== undefined) handler(msg, ev);
  };
  globalThis.addEventListener('message', fn);
  return () => globalThis.removeEventListener('message', fn);
}

export function listenToManager(handler: (msg: ToPreview, ev: MessageEvent) => void): () => void {
  return listenFor((data) => read(ToPreviewModel, data), handler);
}

export function listenToPreview(handler: (msg: ToManager, ev: MessageEvent) => void): () => void {
  return listenFor((data) => read(ToManagerModel, data), handler);
}

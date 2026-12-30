/** Handles messages coming from the preview iframe. */
import {
  DOCS_RENDERED,
  SET_GLOBALS,
  STORY_ARGS_UPDATED,
  STORY_ERRORED,
  STORY_PREPARED,
  STORY_RENDERED,
} from '../../coreEvents';
import type { ToManager } from '../../shared/channel/channel';
import { currentLocale } from '../common/i18n';
import type { App } from './app';
import { canvasArrived, previewFailed, previewStarted } from './canvas/canvasLoading';
import { drawDevice } from './canvas/canvasSize';
import { keepFirstCanvas } from './canvas/firstCanvas';
import { partsKnown } from './canvas/steadyParts';
import { applyLayout, applyViewport, syncA11y } from './layout';
import { codeChecked, editOf } from './panels/codeEdits';
import { dispatchEvent, registry } from './registry';
import { startingGlobals } from './settings/componentSettings';
import { renderPage } from './settings/pages';
import { docsColors } from './settings/uiMode';
import { diffArgs, REVIEW_PATH, state } from './state';
import { isHeld } from './toolbar/autoplay';
import { applyUrlGlobals, readUrl, syncUrl, urlArgsApplied } from './url';

/** Storybook's default for `configureActions({ limit })`. */
const MAX_ACTIONS = 50;
/** `configureActions({ clearOnStoryChange: false })`, as the last action said. */
let keepActions = false;

/** Asks the preview to show the selected story, applying args from the URL once. */
export function requestSelected(app: App, includeDiff: boolean): void {
  if (state.selectedId === undefined) return;
  const { urlArgs, reveal } = state;
  const colors = docsColors();
  state.urlArgs = undefined;
  state.reveal = undefined;
  app.post({
    type: 'selectStory',
    id: state.selectedId,
    viewMode: state.viewMode,
    args: includeDiff ? diffArgs() : {},
    ...(includeDiff ? { code: writtenTexts() } : {}),
    ...(urlArgs === undefined ? {} : { urlArgs }),
    ...(state.autoplay ? {} : { autoplay: false }),
    storyCode: state.viewMode === 'story' ? editOf(state.selectedId)?.code : undefined,
    globals: state.globals,
    locale: currentLocale(),
    colorMode: colors.mode,
    colorShade: colors.shade,
    ...(colors.theme === undefined ? {} : { colorTheme: colors.theme }),
    ...(reveal?.id === state.selectedId ? { reveal } : {}),
  });
}

const writtenTexts = (): Record<string, string> =>
  Object.fromEntries(Object.entries(state.code).map(([arg, { text }]) => [arg, text]));

/** Another entry is selected: nothing is known of its story yet. */
export function resetStoryState(): void {
  urlArgsApplied();
  state.args = {};
  state.code = {};
  state.initialArgs = {};
  state.argTypes = {};
  if (!keepActions) state.actions = [];
  state.play = undefined;
  state.awaited = true;
  state.a11y = undefined;
  state.storyGlobals = {};
  state.source = undefined;
  state.error = undefined;
  state.renderMs = undefined;
}

function logAction(msg: Extract<ToManager, { type: 'action' }>): void {
  const last = state.actions.at(-1);
  if (last?.name === msg.name && JSON.stringify(last.args) === JSON.stringify(msg.args)) {
    last.count += 1;
    last.time = msg.time;
  } else {
    state.actions.push({
      id: (last?.id ?? 0) + 1,
      name: msg.name,
      args: msg.args,
      time: msg.time,
      count: 1,
    });
  }
  keepActions = msg.keep === true;
  state.actions = state.actions.slice(-(msg.limit ?? MAX_ACTIONS));
}

export function handlePreviewMessage(
  app: App,
  msg: ToManager,
  onShortcut: (msg: Extract<ToManager, { type: 'shortcut' }>) => void,
): void {
  switch (msg.type) {
    case 'previewReady': {
      state.previewReady = true;
      previewStarted(app);
      syncA11y(app, true);
      state.globalTypes = msg.globalTypes;
      state.initialGlobals = msg.initialGlobals;
      state.locales = msg.locales ?? {};
      // A page may have no story behind it, or one that is slow or fails: addons still learn what the
      // project set, such as the themes of the dark mode addon
      if (state.page !== undefined) state.parameters = msg.parameters ?? {};
      const starting = startingGlobals(state.globals);
      state.globals = { ...msg.initialGlobals, ...state.globals, ...starting };
      applyUrlGlobals();
      // So that a copied link shows the same, once it is known what the address asks for
      if (Object.keys(starting).length > 0 && state.selectedId !== undefined) syncUrl();
      // Only now the theme and the language of its previews are known
      if (state.page === REVIEW_PATH) renderPage();
      applyViewport();
      app.renderToolbar();
      dispatchEvent(SET_GLOBALS, [{ globals: state.globals, globalTypes: msg.globalTypes }]);
      requestSelected(app, true);
      break;
    }
    case 'storiesUpdated': {
      requestSelected(app, true);
      break;
    }
    case 'storyPrepared': {
      if (msg.id !== state.selectedId) return;
      partsKnown();
      state.args = msg.args;
      state.code = msg.code ?? {};
      state.initialArgs = msg.initialArgs;
      state.argTypes = msg.argTypes;
      state.parameters = msg.parameters;
      state.storyGlobals = msg.storyGlobals;
      urlArgsApplied();
      state.source = msg.source;
      state.error = undefined;
      state.awaited = false;
      applyViewport();
      app.renderPanel();
      app.renderToolbar();
      const { id, args, initialArgs, argTypes, parameters } = msg;
      dispatchEvent(STORY_PREPARED, [{ id, args, initialArgs, argTypes, parameters }]);
      break;
    }
    case 'codeChecked': {
      codeChecked(msg.id, msg.error);
      app.renderPanel();
      break;
    }
    case 'argsUpdated': {
      if (msg.id !== state.selectedId) return;
      state.args = msg.args;
      state.code = msg.code ?? {};
      state.argTypes = msg.argTypes ?? state.argTypes;
      state.source = msg.source;
      syncUrl();
      app.renderPanel();
      dispatchEvent(STORY_ARGS_UPDATED, [{ storyId: msg.id, args: msg.args }]);
      break;
    }
    case 'previewFailed': {
      previewFailed(app, msg.message);
      break;
    }
    case 'storyRendered': {
      canvasArrived();
      keepFirstCanvas(msg.id);
      state.renderMs = msg.ms;
      state.error = undefined;
      drawDevice();
      app.renderToolbar();
      dispatchEvent(STORY_RENDERED, [msg.id]);
      break;
    }
    case 'storyError': {
      canvasArrived();
      state.awaited = false;
      state.error = { message: msg.message, stack: msg.stack };
      app.renderPanel();
      dispatchEvent(STORY_ERRORED, [{ title: msg.message, description: msg.stack ?? '' }]);
      break;
    }
    case 'action': {
      // A story that was left may still be running (its play function): not this story's
      if (msg.id !== state.selectedId) return;
      logAction(msg);
      app.renderPanel();
      break;
    }
    case 'playStatus': {
      if (msg.id !== state.selectedId) return;
      const waited = isHeld();
      state.play = { status: msg.status, steps: msg.steps, error: msg.error };
      app.renderPanel();
      // Its button to run the interactions
      if (isHeld() !== waited) app.renderToolbar();
      break;
    }
    case 'a11yResults': {
      if (msg.id !== state.selectedId) return;
      const { mode, violations, passes, incomplete } = msg;
      state.a11y = { mode, violations, passes, incomplete };
      app.renderPanel();
      break;
    }
    case 'navigate': {
      app.select(msg.id);
      break;
    }
    case 'shortcut': {
      onShortcut(msg);
      break;
    }
    case 'addonEvent': {
      registry().receive(msg.event, msg.args);
      break;
    }
    case 'docsRendered': {
      canvasArrived();
      keepFirstCanvas(msg.id);
      // A page that finishes after another entry was opened says nothing about that one
      if (msg.id === state.selectedId && state.viewMode === 'docs') {
        state.renderMs = msg.ms;
        state.parameters = msg.parameters ?? {};
        app.renderToolbar();
      }
      dispatchEvent(DOCS_RENDERED, [msg.id]);
      break;
    }
  }
}

let arrived: string | undefined;

/** Whether back or forward has just led to this story (asked once). */
export function arrivedAt(id: string): boolean {
  const yes = arrived === id;
  arrived = undefined;
  return yes;
}

/** Back and forward in the browser. */
export function listenToHistory(app: App): void {
  globalThis.addEventListener('popstate', () => {
    const was = state.selectedId;
    readUrl();
    if (state.selectedId !== was) {
      // Another story: what the panels held of the one that was left goes (its args would be
      // written to this address). That also drops the args of the address, so it is read again.
      resetStoryState();
      readUrl();
      arrived = state.selectedId;
    }
    renderPage();
    if (state.page === undefined) {
      if (state.selectedId !== undefined) app.select(state.selectedId, false);
    } else {
      applyLayout(app);
      app.renderSidebar();
    }
  });
}

/** Says over the canvas that what was chosen is on its way, or did not come (./canvasWait.ts draws it). */
import { t } from '../../common/i18n';
import type { App } from '../app';
import { isShowingRef } from '../sidebar/refs';
import { state } from '../state';
import { canvasSign, iframe, isCanvasBlank, setCanvasLoading } from '../ui';
import { canvasWait, FAILED_MS } from './canvasWait';
import { letPartsGo } from './steadyParts';

const wait = canvasWait(canvasSign);

/** What is on its way, as the sidebar calls it: `Button / Primary`. */
function selectedTitle(): string | undefined {
  const entry = state.selectedId === undefined ? undefined : state.index.entries[state.selectedId];
  return entry === undefined
    ? undefined
    : `${entry.title.split('/').at(-1) ?? entry.title} / ${entry.name}`;
}

/** The selected entry was asked for. */
export function waitForCanvas(app: App): void {
  const retry = (): void => {
    reloadCanvas(app);
  };
  wait.start({ title: selectedTitle(), blank: isCanvasBlank(), retry });
}

/** The canvas shows it, or its error, or there is nothing to wait for. */
export function canvasArrived(): void {
  setCanvasLoading(false);
  wait.done();
  letPartsGo();
}

/** Loads the page in the canvas again: it says `previewReady`, which selects the entry again. */
function reloadCanvas(app: App): void {
  state.error = undefined;
  state.awaited = true;
  state.previewReady = false;
  setCanvasLoading(true);
  waitForCanvas(app);
  app.renderPanel();
  // Not `location.reload()`, which a composed catalog of another origin refuses
  iframe.src = new URL(iframe.src, document.baseURI).href;
}

/** The page in the canvas runs: what failed in it until now did not stop it. */
export function previewStarted(app: App): void {
  if (!wait.recover()) return;
  state.error = undefined;
  waitForCanvas(app);
  app.renderPanel();
}

/** The page in the canvas said that something failed. It counts only while no story was ever shown. */
export function previewFailed(app: App, message: string): void {
  if (state.previewReady) return;
  const failure = {
    text: t('The page that shows the stories could not start.'),
    detail: message,
    retry: () => {
      reloadCanvas(app);
    },
    onShown: () => {
      // The panels have nothing to wait for any more
      state.error = { message };
      app.renderPanel();
    },
  };
  wait.fail(failure, FAILED_MS);
}

/** Without the list of stories the whole page has nothing to show. */
export function indexFailed(error: unknown): void {
  wait.fail({
    text: t('The list of stories could not be loaded.'),
    detail: error instanceof Error ? error.message : String(error),
    retry: () => location.reload(),
  });
}

// A composed catalog does not say when it has drawn its story, only its page that it is there
iframe.addEventListener('load', () => {
  if (isShowingRef()) canvasArrived();
});

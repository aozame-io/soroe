/** Manager UI entry: wires sidebar, toolbar, canvas iframe and addon panel together. */
import { jsx, render } from '#preact';

import { GLOBALS_UPDATED, STORY_CHANGED } from '../../coreEvents';
import { listenToPreview, send } from '../../shared/channel/channel';
import type { Globals } from '../../shared/types';
import { currentLocale, setLocale } from '../common/i18n';
import { fetchIndex, shareIndex } from '../preview/loader';
import { startAddons } from './api';
import type { App } from './app';
import { canvasArrived, waitForCanvas } from './canvas/canvasLoading';
import { postToGrid, registerGrid, renderGrid, restartGrid } from './canvas/grid';
import { listenToViewport } from './canvas/viewportResize';
import { managerContext } from './context';
import { connectDevServer } from './devServer';
import { applyLayout, applyTheme, applyViewport, keepParts, watchSystemTheme } from './layout';
import { applyManagerConfig, applyUrlLayout } from './managerLayout';
import {
  arrivedAt,
  handlePreviewMessage,
  listenToHistory,
  requestSelected,
  resetStoryState,
} from './messages';
import { renderPanel } from './panels/panel';
import { listenToResizer } from './panels/panelResizer';
import { keepTabsInRow } from './panels/panelTabsOverflow';
import { dispatchEvent, getConfig, onConfig } from './registry';
import { applyChanges, loadChanges, renderChangesSwitch } from './review/changes';
import { renderCompare } from './review/compare';
import { onReviewMessage, registerReview, renderReviewChrome } from './review/review';
import { openSearch } from './search/openSearch';
import { noteOpened } from './search/recent';
import { redrawSearch, refreshSearch } from './search/searchSections';
import type { OwnMessage } from './serverMessages';
import { handleShortcut, installKeyboard } from './settings/keyboard';
import { uiLocale } from './settings/locale';
import { renderPage } from './settings/pages';
import { registerSettings } from './settings/settings';
import { listenToFilter } from './sidebar/filterBox';
import { firstEntryId, firstStoryId } from './sidebar/firstEntry';
import { IndexErrors } from './sidebar/indexErrors';
import { loadFirstIndex, loadIndex } from './sidebar/loadIndex';
import { closeNarrowSidebar, listenToNarrow } from './sidebar/narrowSidebar';
import { RefLogins } from './sidebar/refLogin';
import { isShowingRef, loadRefs, pointCanvas, refTitles } from './sidebar/refs';
import { revealSelected } from './sidebar/reveal';
import { RowMenuButton } from './sidebar/rowMenuButton';
import { sidebarData } from './sidebar/sidebarData';
import { drawSidebar } from './sidebar/sidebarDraw';
import { installSidebarMenu, installTagFilter } from './sidebar/sidebarPopups';
import { listenToSidebarResizer } from './sidebar/sidebarResizer';
import { ancestorKeys } from './sidebar/sidebarTree';
import { config, isGrid, state, store } from './state';
import { onTestsMessage } from './testing/testState';
import { installTestWidget, renderTestWidget } from './testing/testWidget';
import { renderToolbar } from './toolbar/toolbarDraw';
import { drawToolbarOnce } from './toolbar/toolbarOnce';
import { keepToolsInRow } from './toolbar/toolbarOverflow';
import { banner, iframe, labelUi, sidebarBody } from './ui';
import { readUrl, syncUrl } from './url';
import { layoutParams } from './urlParams';

let revealed: string | undefined; // the story whose ancestors were last expanded in the sidebar

const app: App = {
  post: (msg) => {
    if (iframe.contentWindow !== null) send(iframe.contentWindow, msg);
    postToGrid(msg);
  },
  select: (id, push = true) => {
    drawToolbarOnce(() => {
      select(id, push);
    });
  },
  setGlobals: (patch: Globals) => {
    state.globals = { ...state.globals, ...patch };
    app.post({ type: 'setGlobals', globals: patch });
    syncUrl();
    applyViewport();
    app.renderToolbar();
    const { globals, storyGlobals, userGlobals } = managerContext();
    dispatchEvent(GLOBALS_UPDATED, [{ globals, storyGlobals, userGlobals }]);
  },
  renderSidebar: () => {
    renderTagFilter();
    renderReviewChrome(app);
    renderChangesSwitch(app);
    renderGrid(app);
    renderTestWidget(app);
    const data = sidebarData();
    drawSidebar(
      sidebarBody,
      {
        ...data,
        loading: !state.indexLoaded,
        onSearch: () => openSearch(app, state.query),
        options: getConfig().sidebar,
        plainGroups: refTitles(),
        modifiedFilter: state.statusFilters.included.includes('status-value:modified'),
        selectedId: isGrid(state.page) ? undefined : state.selectedId,
        expanded: state.expanded,
        rowMenu: (n, isRoot, current) => jsx(RowMenuButton, { app, n, isRoot, current }),
        onSelect: (id) => {
          app.select(id);
          closeNarrowSidebar(app);
        },
        onToggle: (key) => {
          if (!state.expanded.delete(key)) state.expanded.add(key);
          store.set('expanded', [...state.expanded]);
          app.renderSidebar();
        },
      },
      jsx(RefLogins, { onSignedIn: () => void onSignedIn() }),
    );
    redrawSearch(); // it lists the same entries
  },
  renderPanel: () => {
    renderPanel(app);
    renderCompare(app); // the args it shows may have changed
  },
  renderToolbar: () => {
    renderToolbar(app);
  },
  context: managerContext,
};

function select(id: string, push: boolean): void {
  const entry = state.index.entries[id];
  if (entry === undefined) return;
  // `arrivedAt`: back or forward in the browser has already put this story in the state
  const changed = id !== state.selectedId || arrivedAt(id);
  if (id !== state.selectedId) resetStoryState();
  // Back from a page (the grid), or in the history of one entry: the sidebar stays where it is
  const isBack = id === revealed && (state.page !== undefined || !push);
  state.page = undefined;
  renderPage();
  // Reveal a newly selected story once; the user can still collapse its component afterwards.
  if (id !== revealed) {
    revealed = id;
    ancestorKeys(entry.title).forEach((key) => void state.expanded.add(key));
    store.set('expanded', [...state.expanded]);
  }
  state.selectedId = id;
  state.viewMode = entry.type === 'docs' ? 'docs' : 'story';
  document.title = `${entry.title.split('/').at(-1) ?? entry.title} › ${entry.name} · ${config.title}`;
  // A composed (ref) entry is shown by the other catalog's own iframe
  const isRef = pointCanvas(id);
  waitForCanvas(app);
  if (changed && !isRef) keepParts(app);
  if (!isRef && state.previewReady) requestSelected(app, false);
  syncUrl(!push);
  applyLayout(app);
  if (changed) dispatchEvent(STORY_CHANGED, [id]);
  noteOpened(id);
  app.renderSidebar();
  app.renderPanel();
  if (!isBack) revealSelected(sidebarBody, !push);
}

let renderTagFilter = (): void => undefined;
installKeyboard(app);
listenToHistory(app);
listenToFilter(app);
listenToResizer();
listenToSidebarResizer(app);
listenToViewport(app);

// ---------- preview messages ----------
listenToPreview((msg, ev) => {
  if (ev.source !== iframe.contentWindow || isShowingRef()) return;
  drawToolbarOnce(() => {
    handlePreviewMessage(app, msg, (s) => {
      handleShortcut(app, s);
    });
    // Only now the theme and the language to start with are known
    if (msg.type === 'previewReady') restartGrid();
  });
});

// ---------- index & live reload ----------
/** The story the page was opened with, while it is not in the index (its catalog needs a login). */
let awaited: { id: string; shown: string | undefined } | undefined;

/** The reader closed the login window of a composed catalog. */
async function onSignedIn(load = loadRefs()): Promise<void> {
  await load;
  await loadIndex(fetchIndex());
  app.renderSidebar();
  // Go to the story of the link, unless the reader has moved on meanwhile
  if (awaited !== undefined && awaited.shown === state.selectedId) app.select(awaited.id);
}

async function onDevMessage(msg: OwnMessage): Promise<void> {
  if (msg.type === 'review') {
    onReviewMessage(msg.review);
    return;
  }
  if (msg.type === 'changes') {
    applyChanges(msg.changes);
    return;
  }
  if (msg.type === 'tests') {
    onTestsMessage(msg.state);
    return;
  }
  if (msg.type === 'reload') {
    location.reload();
    return;
  }
  if (msg.type === 'error') {
    banner.hidden = false;
    render(jsx(IndexErrors, { errors: msg.errors }), banner);
    return;
  }
  banner.hidden = true;
  // A compiled MDX page is a lazily imported module the preview has already cached: reload the canvas.
  if (msg.files.some((f) => f.endsWith('.mdx'))) {
    state.previewReady = false;
    waitForCanvas(app);
    iframe.contentWindow?.location.reload();
  }
  void refreshSearch();
  // The canvas itself is hot-reloaded by Bun's dev server; only the sidebar needs refreshing here.
  if (!msg.indexChanged) return;
  await loadIndex(fetchIndex());
  // The canvas reads the index when Bun gives it the new code, which can be before the server made the new one
  app.post({ type: 'indexChanged' });
  if (state.selectedId !== undefined && !(state.selectedId in state.index.entries)) {
    const next = firstStoryId();
    if (next !== undefined) app.select(next);
  }
  app.renderSidebar();
}

/** Picks the UI's language, then draws what does not change afterwards. */
async function startUi(): Promise<void> {
  await setLocale(uiLocale());
  document.documentElement.lang = currentLocale();
  labelUi();
  keepTabsInRow();
  keepToolsInRow(app);
  registerGrid(app);
  installSidebarMenu(app);
  listenToNarrow(app);
  renderTagFilter = installTagFilter(app);
  registerSettings(app);
  registerReview(app);
  installTestWidget(app);
}

export async function boot(): Promise<void> {
  // asked for before anything is waited for; a dev server's index changes, so it is not shared
  const index = config.dev ? fetchIndex() : shareIndex();
  void Promise.allSettled([index]); // a failure is reported where the index is awaited, below
  await startUi();
  state.awaited = true;
  waitForCanvas(app);
  startAddons(app);
  applyTheme(app);
  watchSystemTheme(app);
  applyManagerConfig(true);
  onConfig(() => {
    drawToolbarOnce(() => {
      applyTheme(app);
      applyManagerConfig();
      applyLayout(app);
      app.renderSidebar();
      app.renderPanel();
    });
  });
  readUrl();
  applyUrlLayout(layoutParams(location.search));
  renderPage();
  if (!(await loadFirstIndex(app, index, () => void onSignedIn(Promise.resolve())))) return;
  // a page shown before the index came (the review names its stories from it) renders again
  if (state.page !== undefined) renderPage();
  if (state.selectedId === undefined) {
    state.selectedId = firstEntryId();
  } else if (!(state.selectedId in state.index.entries)) {
    const id = state.selectedId;
    state.selectedId = firstStoryId();
    awaited = { id, shown: state.selectedId };
  }
  const { selectedId } = state;
  if (selectedId === undefined) canvasArrived();
  drawToolbarOnce(() => {
    if (selectedId === undefined || state.page !== undefined) {
      app.renderSidebar();
      // The story behind the page says which themes there are
      if (state.previewReady) requestSelected(app, false);
    } else app.select(selectedId, false);
    applyViewport();
    applyLayout(app);
  });
  if (config.dev) {
    void loadChanges();
    connectDevServer(app, (msg) => void onDevMessage(msg));
  }
}

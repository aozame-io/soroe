import { jsx, render } from '#preact';

import { GLOBALS_UPDATED, STORY_CHANGED } from '../../coreEvents';
/** Manager UI entry: wires sidebar, toolbar, canvas iframe and addon panel together. */
import { stringArray } from '../../guards';
import { mergeIndexes } from '../../refs';
import type { Globals } from '../../types';
import { listenToPreview, send } from '../channel';
import { currentLocale, setLocale } from '../i18n';
import { fetchIndex, shareIndex } from '../preview/loader';
import { startAddons } from './api';
import type { App } from './app';
import { belowTree } from './belowTree';
import { loadChanges, onChangesMessage, renderChangesButton } from './changes';
import { renderCompare } from './compare';
import { managerContext } from './context';
import { connectDevServer } from './devServer';
import { IndexErrors } from './indexErrors';
import { handleShortcut, installKeyboard } from './keyboard';
import { applyLayout, applyTheme, applyViewport, watchSystemTheme } from './layout';
import { uiLocale } from './locale';
import { applyManagerConfig, applyUrlLayout } from './managerLayout';
import { handlePreviewMessage, requestSelected, resetStoryState } from './messages';
import { closeNarrowSidebar, listenToNarrow } from './narrowSidebar';
import { renderPage } from './pages';
import { renderPanel } from './panel';
import { listenToResizer } from './panelResizer';
import { keepTabsInRow } from './panelTabsOverflow';
import { isShowingRef, loadRefs, pointCanvas, refTitles, refIndexEntries, rootRules } from './refs';
import { dispatchEvent, getConfig, onConfig } from './registry';
import { onReviewMessage, registerReview, renderReviewChrome } from './review';
import { RowMenuButton } from './rowMenuButton';
import { listenToSearch } from './search';
import { registerSettings } from './settings';
import { sidebarData } from './sidebarData';
import { drawSidebar } from './sidebarDraw';
import { installSidebarMenu, installTagFilter } from './sidebarPopups';
import { listenToSidebarResizer } from './sidebarResizer';
import { ancestorKeys, leafOrder } from './sidebarTree';
import { config, state, store } from './state';
import { sidebarIndex } from './tagFilter';
import { onTestsMessage } from './testState';
import { installTestWidget, renderTestWidget } from './testWidget';
import { refreshTexts } from './textResults';
import { renderToolbar } from './toolbarDraw';
import { drawToolbarOnce } from './toolbarOnce';
import { keepToolsInRow } from './toolbarOverflow';
import { banner, iframe, labelUi, sidebarBody } from './ui';
import { readUrl, syncUrl } from './url';
import { layoutParams } from './urlParams';
import { listenToViewport } from './viewportResize';

import row from './tree.module.css';

/** The story whose ancestors were last expanded in the sidebar. */
let revealed: string | undefined;

const app: App = {
  post: (msg) => {
    if (iframe.contentWindow !== null) send(iframe.contentWindow, msg);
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
    renderChangesButton(app);
    renderTestWidget(app);
    const data = sidebarData();
    const below = belowTree(app, data.index, () => void onSignedIn());
    drawSidebar(
      sidebarBody,
      {
        ...data,
        foundElsewhere: below.foundElsewhere,
        options: getConfig().sidebar,
        plainGroups: refTitles(),
        modifiedFilter: state.statusFilters.included.includes('status-value:modified'),
        selectedId: state.selectedId,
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
      below.after,
    );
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
  const changed = id !== state.selectedId;
  if (changed) resetStoryState();
  state.page = undefined;
  renderPage();
  if (id !== revealed) {
    // Reveal a newly selected story once; the user can still collapse its component afterwards.
    revealed = id;
    for (const key of ancestorKeys(entry.title)) state.expanded.add(key);
    store.set('expanded', [...state.expanded]);
  }
  state.selectedId = id;
  state.viewMode = entry.type === 'docs' ? 'docs' : 'story';
  document.title = `${entry.title.split('/').at(-1) ?? entry.title} › ${entry.name} · ${config.title}`;
  // A composed (ref) entry is shown by the other catalog's own iframe
  if (!pointCanvas(id) && state.previewReady) requestSelected(app, false);
  syncUrl(!push);
  applyLayout(app);
  if (changed) dispatchEvent(STORY_CHANGED, [id]);
  app.renderSidebar();
  app.renderPanel();
  requestAnimationFrame(() =>
    sidebarBody.querySelector(`.${row['is-selected']}`)?.scrollIntoView({ block: 'nearest' }),
  );
}

/** What the bare URL opens: the first entry, docs pages included (Storybook's `*` selection). */
const firstEntryId = (): string | undefined => leafOrder(state.index, rootRules())[0]?.id;

function firstStoryId(): string | undefined {
  const visible = leafOrder(sidebarIndex(), rootRules());
  // everything filtered out: still open something
  const leaves = visible.length > 0 ? visible : leafOrder(state.index, rootRules());
  return (leaves.find((e) => e.type === 'story') ?? leaves[0])?.id;
}

let renderTagFilter = (): void => undefined;

installKeyboard(app);

globalThis.addEventListener('popstate', () => {
  readUrl();
  renderPage();
  if (state.page === undefined && state.selectedId !== undefined)
    app.select(state.selectedId, false);
});

listenToSearch(app);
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
  });
});

// ---------- index & live reload ----------
async function loadIndex(own = fetchIndex()): Promise<void> {
  state.index = mergeIndexes(await own, refIndexEntries());
}

/** The story the page was opened with, while it is not in the index (its catalog needs a login). */
let awaited: { id: string; shown: string | undefined } | undefined;

/** The reader closed the login window of a composed catalog. */
async function onSignedIn(): Promise<void> {
  await loadRefs();
  await loadIndex();
  app.renderSidebar();
  // Go to the story of the link, unless the reader has moved on meanwhile
  if (awaited !== undefined && awaited.shown === state.selectedId) app.select(awaited.id);
}

async function onDevMessage(msg: Record<string, unknown>): Promise<void> {
  if (msg['type'] === 'review') {
    onReviewMessage(msg);
    return;
  }
  if (msg['type'] === 'changes') {
    onChangesMessage(msg);
    return;
  }
  if (msg['type'] === 'tests') {
    onTestsMessage(msg);
    return;
  }
  if (msg['type'] === 'reload') {
    location.reload();
    return;
  }
  if (msg['type'] === 'error') {
    banner.hidden = false;
    render(jsx(IndexErrors, { errors: stringArray(msg['errors']) ?? [] }), banner);
    return;
  }
  banner.hidden = true;
  // A compiled MDX page is a lazily imported module the preview has already cached: reload the canvas.
  if ((stringArray(msg['files']) ?? []).some((f) => f.endsWith('.mdx'))) {
    state.previewReady = false;
    iframe.contentWindow?.location.reload();
  }
  void refreshTexts(app);
  // The canvas itself is hot-reloaded by Bun's dev server; only the sidebar needs refreshing here.
  if (msg['indexChanged'] !== true) return;
  await loadIndex();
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
  await loadRefs();
  await loadIndex(index);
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

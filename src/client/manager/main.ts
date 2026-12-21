/** Manager UI entry: wires sidebar, toolbar, canvas iframe and addon panel together. Framework-free. */
import { isRecord, stringArray } from '../../guards';
import { mergeIndexes } from '../../refs';
import type { Globals } from '../../types';
import { listenToPreview, send } from '../channel';
import { fetchIndex } from '../preview/loader';
import type { App } from './app';
import { debounce, h } from './dom';
import { handleShortcut, installKeyboard } from './keyboard';
import { applyLayout, applyTheme, applyViewport, watchSystemTheme } from './layout';
import { handlePreviewMessage, requestSelected } from './messages';
import { renderPanel } from './panel';
import {
  isShowingRef,
  loadRefs,
  pointCanvas,
  refEntryOf,
  refIndexEntries,
  renderRefPanel,
} from './refs';
import { ancestorKeys, buildTree, filterEntries, leafOrder, renderTree } from './sidebar';
import { config, state, store } from './state';
import { renderToolbar } from './toolbar';
import { banner, iframe, main as mainEl, resizer, search, sidebarBody } from './ui';
import { readUrl, syncUrl, urlArgsApplied } from './url';

function resetStoryState(): void {
  urlArgsApplied();
  state.args = {};
  state.initialArgs = {};
  state.argTypes = {};
  state.actions = [];
  state.play = undefined;
  state.a11y = undefined;
  state.storyGlobals = {};
  state.source = undefined;
  state.error = undefined;
  state.renderMs = undefined;
}

/** The story whose ancestors were last expanded in the sidebar. */
let revealed: string | undefined;

const app: App = {
  post: (msg) => {
    if (iframe.contentWindow !== null) send(iframe.contentWindow, msg);
  },
  select: (id, push = true) => {
    const entry = state.index.entries[id];
    if (entry === undefined) return;
    if (id !== state.selectedId) resetStoryState();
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
    app.renderSidebar();
    app.renderPanel();
    requestAnimationFrame(() =>
      sidebarBody.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' }),
    );
  },
  setGlobals: (patch: Globals) => {
    state.globals = { ...state.globals, ...patch };
    app.post({ type: 'setGlobals', globals: patch });
    syncUrl();
    applyViewport();
    app.renderToolbar();
  },
  renderSidebar: () => {
    sidebarBody.replaceChildren(
      renderTree({
        tree: buildTree(state.index),
        selectedId: state.selectedId,
        expanded: state.expanded,
        matches: filterEntries(state.index, state.query),
        onSelect: (id) => app.select(id),
        onToggle: (key) => {
          if (!state.expanded.delete(key)) state.expanded.add(key);
          store.set('expanded', [...state.expanded]);
          app.renderSidebar();
        },
      }),
    );
  },
  renderPanel: () => {
    renderPanel(app);
    const ref = refEntryOf(state.selectedId);
    if (ref !== undefined) renderRefPanel(ref);
  },
  renderToolbar: () => renderToolbar(app),
};

function firstStoryId(): string | undefined {
  const leaves = leafOrder(state.index);
  return (leaves.find((e) => e.type === 'story') ?? leaves[0])?.id;
}

installKeyboard(app);

globalThis.addEventListener('popstate', () => {
  readUrl();
  if (state.selectedId !== undefined) app.select(state.selectedId, false);
});

// ---------- sidebar search ----------
search.addEventListener(
  'input',
  debounce(() => {
    state.query = search.value;
    app.renderSidebar();
  }, 60),
);
search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    // Prefer a story over a docs page. A selector list matches in document order, so query twice.
    const first =
      sidebarBody.querySelector<HTMLElement>('.wc-leaf.is-story') ??
      sidebarBody.querySelector<HTMLElement>('.wc-leaf');
    const id = first?.dataset['id'];
    if (id !== undefined) app.select(id);
  } else if (e.key === 'Escape') {
    search.value = '';
    state.query = '';
    app.renderSidebar();
    search.blur();
  }
});

// ---------- panel resizer ----------
function move(ev: PointerEvent): void {
  const rect = mainEl.getBoundingClientRect();
  if (state.panelPosition === 'right') {
    const width = Math.min(rect.width - 160, Math.max(200, rect.right - ev.clientX));
    mainEl.style.setProperty('--panel-w', `${width}px`);
  } else {
    const height = Math.min(rect.height - 120, Math.max(80, rect.bottom - ev.clientY));
    mainEl.style.setProperty('--panel-h', `${height}px`);
  }
}

resizer.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  resizer.setPointerCapture(e.pointerId);
  iframe.style.pointerEvents = 'none';
  resizer.addEventListener('pointermove', move);
  resizer.addEventListener(
    'pointerup',
    () => {
      resizer.removeEventListener('pointermove', move);
      store.set('panelH', mainEl.style.getPropertyValue('--panel-h'));
      store.set('panelW', mainEl.style.getPropertyValue('--panel-w'));
      iframe.style.pointerEvents = '';
    },
    { once: true },
  );
});

// ---------- preview messages ----------
listenToPreview((msg, ev) => {
  if (ev.source !== iframe.contentWindow || isShowingRef()) return;
  handlePreviewMessage(app, msg, (s) => {
    handleShortcut(app, s);
  });
});

// ---------- index & live reload ----------
async function loadIndex(): Promise<void> {
  state.index = mergeIndexes(await fetchIndex('index.json'), refIndexEntries());
}

async function onDevMessage(raw: unknown): Promise<void> {
  const msg: unknown = JSON.parse(String(raw));
  if (!isRecord(msg)) return;
  if (msg['type'] === 'error') {
    banner.hidden = false;
    banner.replaceChildren(
      h('strong', null, 'Story index failed'),
      h('pre', null, (stringArray(msg['errors']) ?? []).join('\n\n')),
    );
    return;
  }
  banner.hidden = true;
  // A compiled MDX page is a lazily imported module the preview has already cached: reload the canvas.
  if ((stringArray(msg['files']) ?? []).some((f) => f.endsWith('.mdx'))) {
    state.previewReady = false;
    iframe.contentWindow?.location.reload();
  }
  // The canvas itself is hot-reloaded by Bun's dev server; only the sidebar needs refreshing here.
  if (msg['indexChanged'] !== true) return;
  await loadIndex();
  if (state.selectedId !== undefined && !(state.selectedId in state.index.entries)) {
    const next = firstStoryId();
    if (next !== undefined) app.select(next);
  }
  app.renderSidebar();
}

function connectDevServer(): void {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/__web-catalog/ws`);
  ws.addEventListener('message', (ev) => void onDevMessage(ev.data));
  ws.addEventListener(
    'close',
    () => {
      setTimeout(connectDevServer, 1000);
    },
    { once: true },
  );
}

async function start(): Promise<void> {
  applyTheme();
  watchSystemTheme();
  const panelH = store.get('panelH');
  if (typeof panelH === 'string' && panelH !== '') mainEl.style.setProperty('--panel-h', panelH);
  const panelW = store.get('panelW');
  if (typeof panelW === 'string' && panelW !== '') mainEl.style.setProperty('--panel-w', panelW);
  readUrl();
  await loadRefs();
  await loadIndex();
  if (state.selectedId === undefined || !(state.selectedId in state.index.entries))
    state.selectedId = firstStoryId();
  if (state.selectedId === undefined) app.renderSidebar();
  else app.select(state.selectedId, false);
  applyViewport();
  applyLayout(app);
  if (config.dev) connectDevServer();
}

await start();

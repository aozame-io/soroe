/** Manager UI entry: wires sidebar, toolbar, canvas iframe and addon panel together. Framework-free. */
import { isRecord, stringArray } from '../../guards';
import type { Globals } from '../../types';
import { listenToPreview, send } from '../channel';
import { fetchIndex } from '../preview/loader';
import type { App } from './app';
import { managerContext } from './context';
import { debounce, h } from './dom';
import { registerEssentials } from './essentials';
import {
  applyLayout,
  applyTheme,
  applyViewport,
  toggleFullscreen,
  togglePanel,
  toggleSidebar,
  watchSystemTheme,
} from './layout';
import { handlePreviewMessage, requestSelected } from './messages';
import { renderPanel } from './panel';
import { findShortcut, notifyStoryChange, startRegistry } from './registry';
import { buildTree, filterEntries, leafOrder, renderTree } from './sidebar';
import { config, state, store } from './state';
import { renderToolbar } from './toolbar';
import { banner, iframe, main as mainEl, notify, resizer, search, sidebarBody } from './ui';
import { readUrl, syncUrl } from './url';

function resetStoryState(): void {
  state.args = {};
  state.initialArgs = {};
  state.argTypes = {};
  state.actions = [];
  state.play = undefined;
  state.a11y = undefined;
  state.source = undefined;
  state.error = undefined;
  state.renderMs = undefined;
}

const app: App = {
  post: (msg) => {
    if (iframe.contentWindow !== null) send(iframe.contentWindow, msg);
  },
  select: (id, push = true) => {
    const entry = state.index.entries[id];
    if (entry === undefined) return;
    const changed = id !== state.selectedId;
    if (changed) resetStoryState();
    state.selectedId = id;
    state.viewMode = entry.type === 'docs' ? 'docs' : 'story';
    document.title = `${entry.title.split('/').at(-1) ?? entry.title} › ${entry.name} · ${config.title}`;
    if (state.previewReady) requestSelected(app, false);
    syncUrl(!push);
    if (changed) notifyStoryChange(managerContext());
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
  renderPanel: () => renderPanel(app),
  renderToolbar: () => renderToolbar(app),
  context: managerContext,
};

function firstStoryId(): string | undefined {
  const leaves = leafOrder(state.index);
  return (leaves.find((e) => e.type === 'story') ?? leaves[0])?.id;
}

function step(delta: number): void {
  const matches = filterEntries(state.index, state.query);
  const leaves = leafOrder(state.index).filter((e) => matches === null || matches.has(e.id));
  const i = leaves.findIndex((e) => e.id === state.selectedId);
  const next = leaves.at((i + delta) % leaves.length);
  if (next !== undefined) app.select(next.id);
}

// ---------- keyboard ----------
const KEYS: Record<string, () => void> = {
  f: () => toggleFullscreen(app),
  a: () => togglePanel(app),
  s: () => toggleSidebar(app),
  j: () => step(1),
  k: () => step(-1),
};

function handleShortcut(key: string, alt: boolean, meta: boolean): boolean {
  if ((meta && key.toLowerCase() === 'k') || key === '/') {
    search.focus();
    search.select();
    return true;
  }
  if (meta) return false;
  const nav = alt ? { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[key] : undefined;
  if (nav !== undefined) {
    step(nav);
    return true;
  }
  const action = KEYS[key.toLowerCase()] ?? findShortcut(key)?.run;
  action?.();
  return action !== undefined;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

document.addEventListener('keydown', (e) => {
  if (isTyping(e.target)) return;
  if (handleShortcut(e.key, e.altKey, e.metaKey || e.ctrlKey)) e.preventDefault();
});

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
    const first = sidebarBody.querySelector<HTMLElement>('.wc-leaf.is-story, .wc-leaf');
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
  const height = Math.min(rect.height - 120, Math.max(80, rect.bottom - ev.clientY));
  mainEl.style.setProperty('--panel-h', `${height}px`);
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
      iframe.style.pointerEvents = '';
    },
    { once: true },
  );
});

// ---------- preview messages ----------
listenToPreview((msg, ev) => {
  if (ev.source !== iframe.contentWindow) return;
  handlePreviewMessage(app, msg, (s) => {
    handleShortcut(s.key, s.alt, s.meta);
  });
});

// ---------- index & live reload ----------
async function loadIndex(): Promise<void> {
  state.index = await fetchIndex('index.json');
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

function startAddons(): void {
  registerEssentials(app);
  startRegistry({
    getContext: managerContext,
    setGlobals: (patch) => {
      app.setGlobals(patch);
    },
    updateArgs: (patch) => {
      Object.assign(state.args, patch);
      app.post({ type: 'updateArgs', args: patch });
    },
    resetArgs: (keys) => {
      app.post(keys === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys });
    },
    selectStory: (id) => {
      app.select(id);
    },
    rerun: () => {
      app.post({ type: 'rerun' });
    },
    emit: (event, payload) => {
      app.post({ type: 'addonEvent', event, payload });
    },
    refresh: () => {
      app.renderToolbar();
      app.renderPanel();
    },
    storeGet: store.get,
    storeSet: store.set,
    notify,
  });
}

/** Starts the UI. Called by the generated manager entry after every addon module registered. */
export async function boot(): Promise<void> {
  startAddons();
  applyTheme();
  watchSystemTheme();
  const panelH = store.get('panelH');
  if (typeof panelH === 'string' && panelH !== '') mainEl.style.setProperty('--panel-h', panelH);
  readUrl();
  await loadIndex();
  if (state.selectedId === undefined || !(state.selectedId in state.index.entries))
    state.selectedId = firstStoryId();
  if (state.selectedId === undefined) app.renderSidebar();
  else app.select(state.selectedId, false);
  applyViewport();
  applyLayout(app);
  if (config.dev) connectDevServer();
}

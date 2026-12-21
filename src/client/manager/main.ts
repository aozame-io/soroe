/** Manager UI: sidebar, toolbar, canvas iframe and addon panel. Framework-free. */
import type { ArgType, Args, Globals, GlobalType, StoryIndex } from '../../types';
import { listen, send, type PlayStep, type ToManager, type ToPreview } from '../channel';
import { renderControls } from './controls';
import { $, debounce, h, icon } from './dom';
import { buildTree, filterEntries, leafOrder, renderTree } from './sidebar';

declare global {
  interface Window {
    __WEB_CATALOG_CONFIG__: { title: string; dev: boolean; version: string };
  }
}

const config = window.__WEB_CATALOG_CONFIG__ ?? { title: 'Web Catalog', dev: false, version: '' };

const VIEWPORTS: Record<string, { name: string; w?: number; h?: number }> = {
  responsive: { name: 'Responsive' },
  mobile1: { name: 'Small mobile', w: 320, h: 568 },
  mobile2: { name: 'Large mobile', w: 414, h: 896 },
  tablet: { name: 'Tablet', w: 834, h: 1112 },
  desktop: { name: 'Desktop', w: 1280, h: 800 },
};
const DEFAULT_BACKGROUNDS = [
  { name: 'light', value: '#ffffff' },
  { name: 'dark', value: '#1b1c1f' },
  { name: 'gray', value: '#f3f4f6' },
];

type ActionLog = {
  name: string;
  args: unknown[];
  time: number;
  count: number;
}

const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(`wc:${k}`);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(`wc:${k}`, JSON.stringify(v));
    } catch {}
  },
};

const state = {
  index: { v: 1, entries: {} } as StoryIndex,
  selectedId: undefined as string | undefined,
  viewMode: 'story' as 'story' | 'docs',
  args: {} as Args,
  initialArgs: {} as Args,
  argTypes: {} as Record<string, ArgType>,
  parameters: {} as Record<string, any>,
  source: undefined as string | undefined,
  globals: {} as Globals,
  globalTypes: {} as Record<string, GlobalType>,
  actions: [] as ActionLog[],
  play: undefined as { status: string; steps: PlayStep[]; error?: string } | undefined,
  error: undefined as { message: string; stack?: string } | undefined,
  renderMs: undefined as number | undefined,
  query: '',
  expanded: new Set<string>(store.get<string[]>('expanded', [])),
  panelTab: store.get('panelTab', 'controls') as 'controls' | 'actions' | 'interactions' | 'code',
  panelOpen: store.get('panelOpen', true),
  sidebarOpen: store.get('sidebarOpen', true),
  fullscreen: false,
  theme: store.get<'light' | 'dark' | 'auto'>('theme', 'auto'),
  viewport: store.get('viewport', 'responsive'),
  rotated: store.get('rotated', false),
  zoom: 1,
  previewReady: false,
  urlArgs: undefined as Args | undefined,
};

// ---------- layout ----------
const app = $('#app');
const search = h('input', {
  class: 'wc-search',
  type: 'search',
  placeholder: 'Find components',
  'aria-label': 'Search stories',
});
const sidebarBody = h('nav', { class: 'wc-sidebar-body', 'aria-label': 'Stories' });
const iframe = h('iframe', { class: 'wc-iframe', title: 'Story preview', src: 'iframe.html' });
const frameWrap = h('div', { class: 'wc-frame-wrap' }, iframe);
const canvas = h('div', { class: 'wc-canvas' }, frameWrap);
const canvasArea = h('div', { class: 'wc-canvas-area' });
const toolbar = h('div', { class: 'wc-toolbar', role: 'toolbar' });
const panelTabs = h('div', { class: 'wc-tabs', role: 'tablist' });
const panelBody = h('div', { class: 'wc-panel-body' });
const panel = h('section', { class: 'wc-panel', 'aria-label': 'Addons' }, panelTabs, panelBody);
const resizer = h('div', { class: 'wc-resizer', title: 'Drag to resize' });
const banner = h('div', { class: 'wc-banner', hidden: true });
const toast = h('div', { class: 'wc-toast', role: 'status' });
canvasArea.append(canvas, banner);

app.append(
  h(
    'aside',
    { class: 'wc-sidebar' },
    h(
      'header',
      { class: 'wc-brand' },
      h(
        'a',
        { href: './', class: 'wc-logo' },
        h('span', { class: 'wc-logo-mark' }, '◆'),
        h('span', null, config.title),
      ),
    ),
    h('div', { class: 'wc-search-wrap' }, icon('search', 14), search, h('kbd', null, '/')),
    sidebarBody,
  ),
  h('main', { class: 'wc-main' }, toolbar, canvasArea, resizer, panel),
  toast,
);

// ---------- helpers ----------
const post = (msg: ToPreview) => iframe.contentWindow && send(iframe.contentWindow, msg);

function notify(text: string) {
  toast.textContent = text;
  toast.classList.add('is-visible');
  setTimeout(() => toast.classList.remove('is-visible'), 1600);
}

function applyTheme() {
  const dark =
    state.theme === 'dark' ||
    (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

function diffArgs(): Args {
  const out: Args = {};
  for (const [k, v] of Object.entries(state.args)) {
    if (v && typeof v === 'object' && '__fn' in v) continue;
    if (JSON.stringify(v) !== JSON.stringify(state.initialArgs[k])) out[k] = v;
  }
  return out;
}

function syncUrl(replace = true) {
  const params = new URLSearchParams();
  if (state.selectedId) params.set('path', `/${state.viewMode}/${state.selectedId}`);
  const args = diffArgs();
  if (Object.keys(args).length > 0) params.set('args', JSON.stringify(args));
  const g = Object.fromEntries(
    Object.entries(state.globals).filter(([, v]) => v !== undefined && v !== false),
  );
  if (Object.keys(g).length > 0) params.set('globals', JSON.stringify(g));
  const url = `?${params.toString().replaceAll('%2F', '/')}`;
  if (url !== location.search) history[replace ? 'replaceState' : 'pushState'](null, '', url);
}

function readUrl() {
  const params = new URLSearchParams(location.search);
  const path = params.get('path') ?? '';
  const m = /^\/(story|docs)\/(.+)$/.exec(path);
  if (m) {
    state.viewMode = m[1] as 'story' | 'docs';
    state.selectedId = m[2];
  }
  try {
    state.urlArgs = params.get('args') ? JSON.parse(params.get('args')!) : undefined;
    const g = params.get('globals');
    if (g) state.globals = { ...state.globals, ...JSON.parse(g) };
  } catch {}
}

function iframeUrl(): string {
  if (!state.selectedId) return 'iframe.html';
  const p = new URLSearchParams({ id: state.selectedId, viewMode: state.viewMode });
  const args = diffArgs();
  if (Object.keys(args).length > 0) p.set('args', JSON.stringify(args));
  const g = Object.fromEntries(Object.entries(state.globals).filter(([, v]) => v !== undefined));
  if (Object.keys(g).length > 0) p.set('globals', JSON.stringify(g));
  return `iframe.html?${p}`;
}

// ---------- selection ----------
function select(id: string, push = true) {
  const entry = state.index.entries[id];
  if (!entry) return;
  const changed = id !== state.selectedId;
  state.selectedId = id;
  state.viewMode = entry.type === 'docs' ? 'docs' : 'story';
  if (changed) {
    state.args = {};
    state.initialArgs = {};
    state.argTypes = {};
    state.actions = [];
    state.play = undefined;
    state.source = undefined;
    state.error = undefined;
    state.renderMs = undefined;
  }
  document.title = `${entry.title.split('/').pop()} › ${entry.name} · ${config.title}`;
  if (state.previewReady) {
    const overrides = state.urlArgs;
    state.urlArgs = undefined;
    post({
      type: 'selectStory',
      id,
      viewMode: state.viewMode,
      args: overrides,
      globals: state.globals,
    });
  }
  syncUrl(!push);
  renderSidebar();
  renderPanel();
  renderToolbar();
  // keep selection in view
  requestAnimationFrame(() =>
    sidebarBody.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' }),
  );
}

function firstStoryId(): string | undefined {
  const leaves = leafOrder(state.index);
  return (leaves.find((e) => e.type === 'story') ?? leaves[0])?.id;
}

function step(delta: number) {
  const leaves = leafOrder(state.index).filter(
    (e) => !state.query || filterEntries(state.index, state.query)?.has(e.id),
  );
  const i = leaves.findIndex((e) => e.id === state.selectedId);
  const next = leaves[(i + delta + leaves.length) % leaves.length];
  if (next) select(next.id);
}

// ---------- sidebar ----------
function renderSidebar() {
  const tree = renderTree({
    tree: buildTree(state.index),
    selectedId: state.selectedId,
    expanded: state.expanded,
    matches: filterEntries(state.index, state.query),
    onSelect: (id) => select(id),
    onToggle: (key) => {
      if (state.expanded.has(key)) state.expanded.delete(key);
      else state.expanded.add(key);
      store.set('expanded', [...state.expanded]);
      renderSidebar();
    },
  });
  sidebarBody.replaceChildren(tree);
}

search.addEventListener(
  'input',
  debounce(() => {
    state.query = search.value;
    renderSidebar();
  }, 60),
);
search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const first = sidebarBody.querySelector<HTMLElement>('.wc-leaf.is-story, .wc-leaf');
    if (first?.dataset.id) select(first.dataset.id);
  } else if (e.key === 'Escape') {
    search.value = '';
    state.query = '';
    renderSidebar();
    search.blur();
  }
});

// ---------- toolbar ----------
function toolButton(name: string, title: string, onClick: () => void, active = false) {
  return h(
    'button',
    {
      class: `wc-tool ${active ? 'is-active' : ''}`,
      title,
      'aria-label': title,
      'aria-pressed': String(active),
      onClick,
    },
    icon(name),
  );
}

function setGlobals(patch: Globals) {
  state.globals = { ...state.globals, ...patch };
  post({ type: 'setGlobals', globals: patch });
  syncUrl();
  renderToolbar();
}

function renderToolbar() {
  const isDocs = state.viewMode === 'docs';
  const bgs: { name: string; value: string }[] =
    state.parameters.backgrounds?.values ?? DEFAULT_BACKGROUNDS;
  const items: (HTMLElement | null)[] = [
    toolButton('sidebar', 'Toggle sidebar [S]', () => toggleSidebar(), state.sidebarOpen),
    h('span', { class: 'wc-sep' }),
    isDocs ? null : toolButton('zoomIn', 'Zoom in', () => setZoom(state.zoom * 1.25)),
    isDocs ? null : toolButton('zoomOut', 'Zoom out', () => setZoom(state.zoom / 1.25)),
    isDocs ? null : toolButton('zoomReset', 'Reset zoom', () => setZoom(1)),
    isDocs ? null : h('span', { class: 'wc-sep' }),
    h(
      'label',
      { class: 'wc-select', title: 'Background' },
      h('span', {
        class: 'wc-swatch-dot',
        style: `background:${bgs.find((b) => b.name === state.globals.backgrounds)?.value ?? state.globals.backgrounds ?? 'transparent'}`,
      }),
      h(
        'select',
        {
          'aria-label': 'Background',
          onChange: (e: Event) =>
            setGlobals({ backgrounds: (e.target as HTMLSelectElement).value || undefined }),
        },
        h('option', { value: '' }, 'Background'),
        ...bgs.map((b) =>
          h('option', { value: b.name, selected: state.globals.backgrounds === b.name }, b.name),
        ),
      ),
    ),
    toolButton(
      'grid',
      'Toggle grid',
      () => setGlobals({ grid: !state.globals.grid }),
      Boolean(state.globals.grid),
    ),
    toolButton(
      'outline',
      'Toggle outlines',
      () => setGlobals({ outline: !state.globals.outline }),
      Boolean(state.globals.outline),
    ),
    isDocs
      ? null
      : h(
          'label',
          { class: 'wc-select', title: 'Viewport' },
          h(
            'select',
            {
              'aria-label': 'Viewport',
              onChange: (e: Event) => {
                state.viewport = (e.target as HTMLSelectElement).value;
                store.set('viewport', state.viewport);
                applyViewport();
                renderToolbar();
              },
            },
            ...Object.entries(VIEWPORTS).map(([k, v]) =>
              h(
                'option',
                { value: k, selected: state.viewport === k },
                v.w ? `${v.name} ${v.w}×${v.h}` : v.name,
              ),
            ),
          ),
        ),
    !isDocs && state.viewport !== 'responsive'
      ? toolButton(
          'rotate',
          'Rotate viewport',
          () => {
            state.rotated = !state.rotated;
            store.set('rotated', state.rotated);
            applyViewport();
            renderToolbar();
          },
          state.rotated,
        )
      : null,
    ...Object.entries(state.globalTypes)
      .filter(([, g]) => g.toolbar)
      .map(([key, g]) =>
        h(
          'label',
          { class: 'wc-select', title: g.description ?? key },
          h(
            'select',
            {
              'aria-label': g.toolbar!.title ?? key,
              onChange: (e: Event) =>
                setGlobals({ [key]: JSON.parse((e.target as HTMLSelectElement).value) }),
            },
            ...g.toolbar!.items.map((it) => {
              const item = typeof it === 'string' ? { value: it, title: it } : it;
              return h(
                'option',
                {
                  value: JSON.stringify(item.value),
                  selected: Object.is(state.globals[key], item.value),
                },
                `${g.toolbar!.title ? `${g.toolbar!.title  }: ` : ''}${item.title}`,
              );
            }),
          ),
        ),
      ),
    h('span', { class: 'wc-spacer' }),
    state.renderMs !== undefined && !isDocs
      ? h('span', { class: 'wc-badge', title: 'Render time' }, `${state.renderMs} ms`)
      : null,
    toolButton('reload', 'Remount story', () => post({ type: 'rerun' })),
    toolButton('expand', 'Fullscreen [F]', () => toggleFullscreen(), state.fullscreen),
    toolButton('external', 'Open canvas in new tab', () => window.open(iframeUrl(), '_blank')),
    toolButton('link', 'Copy link', () => {
      navigator.clipboard?.writeText(location.href).then(() => notify('Link copied'));
    }),
    toolButton(state.theme === 'dark' ? 'sun' : 'moon', 'Toggle theme', () => {
      const cur = document.documentElement.dataset.theme;
      state.theme = cur === 'dark' ? 'light' : 'dark';
      store.set('theme', state.theme);
      applyTheme();
      renderToolbar();
    }),
    isDocs
      ? null
      : toolButton('panel', 'Toggle addons panel [A]', () => togglePanel(), state.panelOpen),
  ];
  toolbar.replaceChildren(...items.filter((x): x is HTMLElement => Boolean(x)));
}

function setZoom(z: number) {
  state.zoom = Math.min(4, Math.max(0.25, Math.round(z * 100) / 100));
  applyViewport();
}

function applyViewport() {
  const vp = VIEWPORTS[state.viewport] ?? VIEWPORTS.responsive;
  const docs = state.viewMode === 'docs';
  canvas.classList.toggle('is-fixed', Boolean(vp.w) && !docs);
  if (vp.w && !docs) {
    const [w, hh] = state.rotated ? [vp.h!, vp.w] : [vp.w, vp.h!];
    frameWrap.style.width = `${w * state.zoom}px`;
    frameWrap.style.height = `${hh * state.zoom}px`;
    iframe.style.width = `${w}px`;
    iframe.style.height = `${hh}px`;
  } else {
    frameWrap.style.width = '';
    frameWrap.style.height = '';
    iframe.style.width = docs ? '100%' : `${100 / state.zoom}%`;
    iframe.style.height = docs ? '100%' : `${100 / state.zoom}%`;
  }
  iframe.style.transform = state.zoom === 1 || docs ? '' : `scale(${state.zoom})`;
}

function toggleSidebar(force?: boolean) {
  state.sidebarOpen = force ?? !state.sidebarOpen;
  store.set('sidebarOpen', state.sidebarOpen);
  applyLayout();
}
function togglePanel(force?: boolean) {
  state.panelOpen = force ?? !state.panelOpen;
  store.set('panelOpen', state.panelOpen);
  applyLayout();
}
function toggleFullscreen() {
  state.fullscreen = !state.fullscreen;
  applyLayout();
}
function applyLayout() {
  app.classList.toggle('no-sidebar', !state.sidebarOpen || state.fullscreen);
  app.classList.toggle(
    'no-panel',
    !state.panelOpen || state.fullscreen || state.viewMode === 'docs',
  );
  renderToolbar();
}

// ---------- panel ----------
function renderPanel() {
  const tabs: [typeof state.panelTab, string, number | undefined][] = [
    ['controls', 'Controls', Object.keys(state.argTypes).length || undefined],
    ['actions', 'Actions', state.actions.length || undefined],
    ['interactions', 'Interactions', state.play?.steps.length || undefined],
    ['code', 'Code', undefined],
  ];
  panelTabs.replaceChildren(
    ...tabs.map(([key, label, count]) =>
      h(
        'button',
        {
          role: 'tab',
          class: `wc-tab ${state.panelTab === key ? 'is-active' : ''}`,
          'aria-selected': String(state.panelTab === key),
          onClick: () => {
            state.panelTab = key;
            store.set('panelTab', key);
            renderPanel();
          },
        },
        label,
        count ? h('span', { class: 'wc-count' }, String(count)) : null,
        key === 'interactions' && state.play
          ? h('span', { class: `wc-dot is-${state.play.status}` })
          : null,
      ),
    ),
  );
  applyLayout();
  if (state.error && state.panelTab === 'controls' && Object.keys(state.argTypes).length === 0) {
    panelBody.replaceChildren(h('pre', { class: 'wc-error' }, state.error.message));
    return;
  }
  switch (state.panelTab) {
    case 'controls': {
      if (panelBody.contains(document.activeElement) && panelBody.querySelector('.wc-controls'))
        return markChanged();
      panelBody.replaceChildren(
        renderControls({
          args: state.args,
          initialArgs: state.initialArgs,
          argTypes: state.argTypes,
          onChange: (patch) => {
            Object.assign(state.args, patch);
            post({ type: 'updateArgs', args: patch });
          },
          onReset: (keys) => post({ type: 'resetArgs', keys }),
        }),
      );
      break;
    }
    case 'actions': {
      panelBody.replaceChildren(
        h(
          'div',
          { class: 'wc-actions' },
          h(
            'div',
            { class: 'wc-actions-head' },
            h(
              'span',
              { class: 'wc-muted' },
              `${state.actions.reduce((n, a) => n + a.count, 0)} calls`,
            ),
            h(
              'button',
              { class: 'wc-btn', onClick: () => ((state.actions = []), renderPanel()) },
              icon('clear', 14),
              'Clear',
            ),
          ),
          state.actions.length
            ? h(
                'ol',
                { class: 'wc-action-list' },
                ...state.actions
                  .slice()
                  .reverse()
                  .map((a) =>
                    h(
                      'li',
                      null,
                      h('span', { class: 'wc-action-name' }, a.name),
                      h(
                        'code',
                        { class: 'wc-action-args' },
                        a.args.map((x) => formatValue(x)).join(', '),
                      ),
                      a.count > 1 ? h('span', { class: 'wc-count' }, `×${a.count}`) : null,
                      h('time', { class: 'wc-muted' }, new Date(a.time).toLocaleTimeString()),
                    ),
                  ),
              )
            : h(
                'div',
                { class: 'wc-empty' },
                'No actions yet. Interact with the story; calls to function args (e.g. ',
                h('code', null, 'onClick'),
                ') are logged here.',
              ),
        ),
      );
      break;
    }
    case 'interactions': {
      panelBody.replaceChildren(
        state.play
          ? h(
              'div',
              { class: 'wc-play' },
              h(
                'div',
                { class: `wc-play-status is-${state.play.status}` },
                state.play.status === 'running'
                  ? 'Running…'
                  : state.play.status === 'passed'
                    ? 'Pass'
                    : 'Fail',
              ),
              h(
                'ol',
                null,
                ...state.play.steps.map((s) =>
                  h(
                    'li',
                    { class: `is-${s.status}` },
                    h('span', { class: `wc-dot is-${s.status}` }),
                    s.label,
                    s.ms !== undefined ? h('span', { class: 'wc-muted' }, ` ${s.ms} ms`) : null,
                    s.error ? h('pre', { class: 'wc-error' }, s.error) : null,
                  ),
                ),
              ),
              state.play.error && !state.play.steps.some((s) => s.error)
                ? h('pre', { class: 'wc-error' }, state.play.error)
                : null,
              h(
                'button',
                { class: 'wc-btn', onClick: () => post({ type: 'rerun' }) },
                icon('reload', 14),
                'Rerun',
              ),
            )
          : h(
              'div',
              { class: 'wc-empty' },
              'This story has no ',
              h('code', null, 'play'),
              ' function.',
            ),
      );
      break;
    }
    case 'code': {
      panelBody.replaceChildren(
        state.source
          ? h(
              'div',
              { class: 'wc-code' },
              h(
                'button',
                {
                  class: 'wc-btn wc-copy',
                  onClick: () =>
                    navigator.clipboard?.writeText(state.source!).then(() => notify('Copied')),
                },
                icon('copy', 14),
                'Copy',
              ),
              h('pre', null, h('code', null, state.source)),
            )
          : h('div', { class: 'wc-empty' }, 'No source available.'),
      );
      break;
    }
  }
}

function markChanged() {
  for (const tr of panelBody.querySelectorAll('tbody tr')) {
    const key = tr.querySelector('.wc-col-name span')?.textContent;
    if (!key) continue;
    tr.classList.toggle(
      'is-changed',
      JSON.stringify(state.args[key]) !== JSON.stringify(state.initialArgs[key]),
    );
  }
}

function formatValue(v: unknown): string {
  if (v && typeof v === 'object') {
    if ('__event' in v) {
      const { __event, ...rest } = v as Record<string, unknown>;
      const extra = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
      return `${__event}Event${extra}`;
    }
    if ('__element' in v) return `<${(v as any).__element} />`;
  }
  const s = JSON.stringify(v);
  return s === undefined ? 'undefined' : s.length > 200 ? `${s.slice(0, 200)  }…` : s;
}

// ---------- resizer ----------
resizer.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  resizer.setPointerCapture(e.pointerId);
  const main = resizer.parentElement!;
  const move = (ev: PointerEvent) => {
    const rect = main.getBoundingClientRect();
    const hgt = Math.min(rect.height - 120, Math.max(80, rect.bottom - ev.clientY));
    main.style.setProperty('--panel-h', `${hgt}px`);
  };
  const up = () => {
    resizer.removeEventListener('pointermove', move);
    store.set('panelH', main.style.getPropertyValue('--panel-h'));
    iframe.style.pointerEvents = '';
  };
  iframe.style.pointerEvents = 'none';
  resizer.addEventListener('pointermove', move);
  resizer.addEventListener('pointerup', up, { once: true });
});
{
  const ph = store.get('panelH', '');
  if (ph) (resizer.parentElement as HTMLElement).style.setProperty('--panel-h', ph);
}

// ---------- preview messages ----------
listen<ToManager>((msg, ev) => {
  if (ev.source !== iframe.contentWindow) return;
  switch (msg.type) {
    case 'previewReady': {
      state.previewReady = true;
      state.globalTypes = msg.globalTypes;
      state.globals = { ...msg.initialGlobals, ...state.globals };
      renderToolbar();
      if (state.selectedId) {
        const overrides = { ...diffArgs(), ...state.urlArgs };
        state.urlArgs = undefined;
        post({
          type: 'selectStory',
          id: state.selectedId,
          viewMode: state.viewMode,
          args: overrides,
          globals: state.globals,
        });
      }
      break;
    }
    case 'storyPrepared': {
      if (msg.id !== state.selectedId) return;
      state.args = msg.args;
      state.initialArgs = msg.initialArgs;
      state.argTypes = msg.argTypes as Record<string, ArgType>;
      state.parameters = msg.parameters;
      state.source = msg.source;
      state.error = undefined;
      renderPanel();
      renderToolbar();
      break;
    }
    case 'argsUpdated': {
      if (msg.id !== state.selectedId) return;
      state.args = msg.args;
      state.source = msg.source;
      syncUrl();
      renderPanel();
      break;
    }
    case 'storyRendered': {
      state.renderMs = msg.ms;
      state.error = undefined;
      renderToolbar();
      break;
    }
    case 'storyError': {
      state.error = { message: msg.message, stack: msg.stack };
      renderPanel();
      break;
    }
    case 'action': {
      const last = state.actions.at(-1);
      if (
        last &&
        last.name === msg.name &&
        JSON.stringify(last.args) === JSON.stringify(msg.args)
      ) {
        last.count++;
        last.time = msg.time;
      } else state.actions.push({ name: msg.name, args: msg.args, time: msg.time, count: 1 });
      if (state.actions.length > 200) state.actions.shift();
      renderPanel();
      break;
    }
    case 'playStatus': {
      state.play = { status: msg.status, steps: msg.steps, error: msg.error };
      renderPanel();
      break;
    }
    case 'navigate': {
      select(msg.id);
      break;
    }
    case 'shortcut': {
      handleShortcut(msg.key, msg.shift, msg.alt, msg.meta);
      break;
    }
  }
});

// ---------- keyboard ----------
function handleShortcut(key: string, _shift: boolean, alt: boolean, meta: boolean): boolean {
  if ((meta && key.toLowerCase() === 'k') || key === '/') {
    search.focus();
    search.select();
    return true;
  }
  if (meta) return false;
  if (alt && (key === 'ArrowDown' || key === 'ArrowRight')) return (step(1), true);
  if (alt && (key === 'ArrowUp' || key === 'ArrowLeft')) return (step(-1), true);
  switch (key.toLowerCase()) {
    case 'f': {
      toggleFullscreen();
      return true;
    }
    case 'a': {
      togglePanel();
      return true;
    }
    case 's': {
      toggleSidebar();
      return true;
    }
    case 'j': {
      step(1);
      return true;
    }
    case 'k': {
      step(-1);
      return true;
    }
  }
  return false;
}

window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  if (handleShortcut(e.key, e.shiftKey, e.altKey, e.metaKey || e.ctrlKey)) e.preventDefault();
});

window.addEventListener('popstate', () => {
  readUrl();
  if (state.selectedId) select(state.selectedId, false);
});

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

// ---------- index & live reload ----------
async function loadIndex() {
  state.index = await fetch('index.json', { cache: 'no-store' }).then((r) => r.json());
}

function connectDevServer() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/__web-catalog/ws`);
  ws.addEventListener('message', async (ev) => {
    const msg = JSON.parse(String(ev.data)) as {
      type: 'index' | 'error';
      errors?: string[];
      indexChanged?: boolean;
    };
    if (msg.type === 'error') {
      banner.hidden = false;
      banner.replaceChildren(
        h('strong', null, 'Story index failed'),
        h('pre', null, (msg.errors ?? []).join('\n\n')),
      );
      return;
    }
    banner.hidden = true;
    // The canvas itself is hot-reloaded by Bun's dev server; only the sidebar needs refreshing here.
    if (msg.indexChanged === true) {
      await loadIndex();
      if (state.selectedId !== undefined && !(state.selectedId in state.index.entries)) {
        const next = firstStoryId();
        if (next !== undefined) select(next);
      }
      renderSidebar();
    }
  });
  ws.addEventListener('close', () => setTimeout(connectDevServer, 1000), { once: true });
}

async function main() {
  applyTheme();
  readUrl();
  await loadIndex();
  if (!state.selectedId || !state.index.entries[state.selectedId])
    state.selectedId = firstStoryId();
  if (state.selectedId) select(state.selectedId, false);
  else renderSidebar();
  applyViewport();
  applyLayout();
  if (config.dev) connectDevServer();
}

main();

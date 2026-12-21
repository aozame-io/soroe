/** Toolbar above the canvas: zoom, backgrounds, grid/outline, viewport, user globals, utilities. */
import type { GlobalType } from '../../types';
import {
  backgroundGlobal,
  backgroundOptions,
  backgroundsDisabled,
  viewportDisabled,
  viewportGlobal,
  viewportOptions,
} from '../addons';
import type { App } from './app';
import { h, icon, valueOf, type IconName } from './dom';
import { setZoom, toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { shortcutLabel } from './shortcuts';
import { globalOf, state } from './state';
import { copy, toolbar } from './ui';
import { iframeUrl } from './url';

type Item = HTMLElement | null;

function toolButton(
  name: IconName,
  title: string,
  onClick: () => void,
  active = false,
  disabled = false,
): HTMLElement {
  return h(
    'button',
    {
      class: `wc-tool ${active ? 'is-active' : ''}`,
      title,
      'aria-label': title,
      'aria-pressed': String(active),
      disabled,
      onClick,
    },
    icon(name),
  );
}

const LOCKED = 'Set by this story (globals)';

const sep = (): HTMLElement => h('span', { class: 'wc-sep' });

/** `globals.backgrounds = { value, grid }`, options from `parameters.backgrounds.options`. */
function backgroundTools(app: App): Item[] {
  if (backgroundsDisabled(state.parameters)) return [];
  const options = backgroundOptions(state.parameters);
  const { value: raw, locked } = globalOf('backgrounds');
  const current = backgroundGlobal({ backgrounds: raw });
  const set = (patch: { value?: string | undefined; grid?: boolean }): void => {
    app.setGlobals({ backgrounds: { ...current, ...patch } });
  };
  const swatch =
    current.value === undefined ? 'transparent' : (options[current.value]?.value ?? 'transparent');
  const picker = h(
    'label',
    { class: 'wc-select', title: locked ? LOCKED : 'Change the background of the preview' },
    h('span', { class: 'wc-swatch-dot', style: `background:${swatch}` }),
    h(
      'select',
      {
        'aria-label': 'Background',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '' }, 'Background'),
      Object.entries(options).map(([key, b]) =>
        h('option', { value: key, selected: current.value === key }, b.name),
      ),
    ),
  );
  const grid = toolButton(
    'grid',
    locked ? LOCKED : 'Apply a grid to the preview',
    () => set({ grid: !current.grid }),
    current.grid,
    locked,
  );
  return [picker, grid];
}

function outlineTool(app: App): HTMLElement {
  const { value, locked } = globalOf('outline');
  const on = value === true;
  const title = locked ? LOCKED : 'Apply outlines to the preview';
  return toolButton('outline', title, () => app.setGlobals({ outline: !on }), on, locked);
}

/** `globals.viewport = { value, isRotated }`, options from `parameters.viewport.options`. */
function viewportTools(app: App): Item[] {
  if (viewportDisabled(state.parameters)) return [];
  const options = viewportOptions(state.parameters);
  const { value: raw, locked } = globalOf('viewport');
  const current = viewportGlobal({ viewport: raw });
  const set = (patch: { value?: string | undefined; isRotated?: boolean }): void => {
    app.setGlobals({ viewport: { ...current, ...patch } });
  };
  const select = h(
    'label',
    { class: 'wc-select', title: locked ? LOCKED : 'Change the size of the preview' },
    h(
      'select',
      {
        'aria-label': 'Viewport',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '', selected: current.value === undefined }, 'Reset viewport'),
      Object.entries(options).map(([key, v]) =>
        h(
          'option',
          { value: key, selected: current.value === key },
          `${v.name} ${v.styles.width}×${v.styles.height}`.replaceAll('px', ''),
        ),
      ),
    ),
  );
  const rotate =
    current.value === undefined
      ? null
      : toolButton(
          'rotate',
          locked ? LOCKED : 'Rotate viewport',
          () => set({ isRotated: !current.isRotated }),
          current.isRotated,
          locked,
        );
  return [select, rotate];
}

function globalPicker(app: App, key: string, g: GlobalType): Item {
  const tb = g.toolbar;
  if (tb === undefined) return null;
  const prefix = tb.title === undefined ? '' : `${tb.title}: `;
  const { value: current, locked } = globalOf(key);
  return h(
    'label',
    { class: 'wc-select', title: locked ? LOCKED : (g.description ?? key) },
    h(
      'select',
      {
        'aria-label': tb.title ?? key,
        disabled: locked,
        onChange: (e) => {
          const value: unknown = JSON.parse(valueOf(e));
          app.setGlobals({ [key]: value });
        },
      },
      tb.items.map((it) => {
        const item = typeof it === 'string' ? { value: it, title: it } : it;
        const selected = Object.is(current, item.value);
        return h(
          'option',
          { value: JSON.stringify(item.value), selected },
          `${prefix}${item.title}`,
        );
      }),
    ),
  );
}

export function renderToolbar(app: App): void {
  const story = state.viewMode !== 'docs';
  const items: Item[] = [
    toolButton(
      'sidebar',
      `Toggle sidebar [${shortcutLabel('toggleNav')}]`,
      () => toggleSidebar(app),
      state.sidebarOpen,
    ),
    sep(),
    ...(story
      ? [
          toolButton('zoomIn', 'Zoom in', () => setZoom(state.zoom * 1.25)),
          toolButton('zoomOut', 'Zoom out', () => setZoom(state.zoom / 1.25)),
          toolButton('zoomReset', 'Reset zoom', () => setZoom(1)),
          sep(),
        ]
      : []),
    ...backgroundTools(app),
    outlineTool(app),
    ...(story ? viewportTools(app) : []),
    ...Object.entries(state.globalTypes).map(([key, g]) => globalPicker(app, key, g)),
    h('span', { class: 'wc-spacer' }),
    story && state.renderMs !== undefined
      ? h('span', { class: 'wc-badge', title: 'Render time' }, `${state.renderMs} ms`)
      : null,
    toolButton('reload', `Remount component [${shortcutLabel('remount')}]`, () =>
      app.post({ type: 'rerun' }),
    ),
    toolButton(
      'expand',
      `Go full screen [${shortcutLabel('fullScreen')}]`,
      () => toggleFullscreen(app),
      state.fullscreen,
    ),
    toolButton('external', 'Open canvas in new tab', () => {
      globalThis.open(iframeUrl(), '_blank');
    }),
    toolButton('link', 'Copy link', () => void copy(location.href, 'Link copied')),
    story
      ? toolButton(
          'panel',
          `Toggle addons panel [${shortcutLabel('togglePanel')}]`,
          () => togglePanel(app),
          state.panelOpen,
        )
      : null,
  ];
  toolbar.replaceChildren(...items.filter((x) => x !== null));
}

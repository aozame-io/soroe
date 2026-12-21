/** Toolbar above the canvas: zoom, backgrounds, grid/outline, viewport, user globals, utilities. */
import type { GlobalType } from '../../types';
import type { App } from './app';
import { h, icon, valueOf, type IconName } from './dom';
import {
  setViewport,
  setZoom,
  toggleFullscreen,
  togglePanel,
  toggleSidebar,
  toggleTheme,
} from './layout';
import { backgroundsOf, globalOf, state, VIEWPORTS } from './state';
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

function backgroundPicker(app: App): HTMLElement {
  const bgs = backgroundsOf(state.parameters);
  const { value: current, locked } = globalOf('backgrounds');
  const swatch =
    bgs.find((b) => b.name === current)?.value ??
    (typeof current === 'string' ? current : 'transparent');
  return h(
    'label',
    { class: 'wc-select', title: locked ? LOCKED : 'Background' },
    h('span', { class: 'wc-swatch-dot', style: `background:${swatch}` }),
    h(
      'select',
      {
        'aria-label': 'Background',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          app.setGlobals({ backgrounds: v === '' ? undefined : v });
        },
      },
      h('option', { value: '' }, 'Background'),
      bgs.map((b) => h('option', { value: b.name, selected: current === b.name }, b.name)),
    ),
  );
}

function toggleGlobal(app: App, key: 'grid' | 'outline', title: string): HTMLElement {
  const { value, locked } = globalOf(key);
  const on = value === true;
  return toolButton(key, locked ? LOCKED : title, () => app.setGlobals({ [key]: !on }), on, locked);
}

function viewportPicker(app: App): Item[] {
  const select = h(
    'label',
    { class: 'wc-select', title: 'Viewport' },
    h(
      'select',
      { 'aria-label': 'Viewport', onChange: (e) => setViewport(app, valueOf(e)) },
      Object.entries(VIEWPORTS).map(([k, v]) =>
        h(
          'option',
          { value: k, selected: state.viewport === k },
          v.size === undefined ? v.name : `${v.name} ${v.size.w}×${v.size.h}`,
        ),
      ),
    ),
  );
  const rotate =
    state.viewport === 'responsive'
      ? null
      : toolButton(
          'rotate',
          'Rotate viewport',
          () => setViewport(app, state.viewport, !state.rotated),
          state.rotated,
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
    toolButton('sidebar', 'Toggle sidebar [S]', () => toggleSidebar(app), state.sidebarOpen),
    sep(),
    ...(story
      ? [
          toolButton('zoomIn', 'Zoom in', () => setZoom(state.zoom * 1.25)),
          toolButton('zoomOut', 'Zoom out', () => setZoom(state.zoom / 1.25)),
          toolButton('zoomReset', 'Reset zoom', () => setZoom(1)),
          sep(),
        ]
      : []),
    backgroundPicker(app),
    toggleGlobal(app, 'grid', 'Toggle grid'),
    toggleGlobal(app, 'outline', 'Toggle outlines'),
    ...(story ? viewportPicker(app) : []),
    ...Object.entries(state.globalTypes).map(([key, g]) => globalPicker(app, key, g)),
    h('span', { class: 'wc-spacer' }),
    story && state.renderMs !== undefined
      ? h('span', { class: 'wc-badge', title: 'Render time' }, `${state.renderMs} ms`)
      : null,
    toolButton('reload', 'Remount story', () => app.post({ type: 'rerun' })),
    toolButton('expand', 'Fullscreen [F]', () => toggleFullscreen(app), state.fullscreen),
    toolButton('external', 'Open canvas in new tab', () => {
      globalThis.open(iframeUrl(), '_blank');
    }),
    toolButton('link', 'Copy link', () => void copy(location.href, 'Link copied')),
    toolButton(state.theme === 'dark' ? 'sun' : 'moon', 'Toggle theme', () => toggleTheme(app)),
    story
      ? toolButton('panel', 'Toggle addons panel [A]', () => togglePanel(app), state.panelOpen)
      : null,
  ];
  toolbar.replaceChildren(...items.filter((x) => x !== null));
}

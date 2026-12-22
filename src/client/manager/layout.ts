/** Theme, viewport, zoom and the sidebar / panel / fullscreen toggles. */
import { toggleClass } from '#ui';

import { themeToCssVars, toTheme } from '../../theming';
import { viewportSize } from '../addons';
import { t } from '../i18n';
import type { App } from './app';
import { comparing } from './compareSource';
import type { LayoutState } from './managerConfig';
import { isNarrow, storeSidebarOpen } from './narrow';
import { syncNavValue } from './navSize';
import { syncPanelValue } from './panelSize';
import { getConfig } from './registry';
import { config, state, store } from './state';
import {
  app as root,
  canvas,
  frameWrap,
  main as mainEl,
  panel,
  renderBrand,
  showSidebar,
  sidebar,
  sidebarResizer,
  toolbar,
} from './ui';

import s from './shell.module.css';

const DARK = '(prefers-color-scheme: dark)';
let themed: string[] = [];

/**
 * Applies `addons.setConfig({ theme })`. Without one the UI follows the OS setting, like
 * Storybook's default "normal" theme; there is no toggle in the UI (Storybook has none either).
 */
export function applyTheme(): void {
  const html = document.documentElement;
  for (const k of themed) html.style.removeProperty(k);
  themed = [];
  const theme = toTheme(getConfig().theme);
  html.dataset['soroeTheme'] = theme?.base ?? (matchMedia(DARK).matches ? 'dark' : 'light');
  if (theme !== undefined) {
    for (const [k, v] of Object.entries(themeToCssVars(theme))) {
      html.style.setProperty(k, v);
      themed.push(k);
    }
  }
  renderBrand({
    title: theme?.brandTitle ?? config.title,
    url: theme?.brandUrl,
    image: theme?.brandImage,
    target: theme?.brandTarget,
  });
}

export function watchSystemTheme(): void {
  matchMedia(DARK).addEventListener('change', applyTheme);
}

/** The width inside the padding; unlimited where nothing is laid out. */
function roomFor(el: HTMLElement): number {
  const { paddingLeft, paddingRight } = getComputedStyle(el);
  const room =
    el.clientWidth - (Number.parseFloat(paddingLeft) || 0) - (Number.parseFloat(paddingRight) || 0);
  return room > 0 ? room : Number.POSITIVE_INFINITY;
}

/** Sizes the canvas from `globals.viewport` + `parameters.viewport` (Storybook 9 shape). */
export function applyViewport(): void {
  const docs = state.viewMode === 'docs';
  const globals = { ...state.globals, ...state.storyGlobals };
  const size = docs ? undefined : viewportSize(globals, state.parameters);
  toggleClass(canvas, s['is-fixed'], size !== undefined);
  const zoom = docs ? 1 : state.zoom;
  const side = comparing() === 'side';
  const columns = side ? 2 : 1;
  let scale = zoom;
  let width: string;
  let height: string;
  if (size === undefined) {
    // Side by side, each frame keeps the width of the whole canvas and is drawn at half the size, so
    // that media queries see the same width as without the comparison
    scale = zoom / columns;
    width = `${100 / zoom}%`;
    height = `${100 / scale}%`;
    frameWrap.style.width = '';
    frameWrap.style.height = '';
  } else {
    if (side) scale *= Math.min(1, roomFor(canvas) / (size.w * columns));
    width = `${size.w}px`;
    height = `${size.h}px`;
    frameWrap.style.width = `${size.w * scale * columns}px`;
    frameWrap.style.height = `${size.h * scale}px`;
  }
  toggleClass(frameWrap, s['is-side'], side);
  for (const frame of frameWrap.querySelectorAll('iframe')) {
    frame.style.width = width;
    frame.style.height = height;
    frame.style.transform = scale === 1 ? '' : `scale(${scale})`;
  }
}

export function setZoom(z: number): void {
  state.zoom = Math.min(4, Math.max(0.25, Math.round(z * 100) / 100));
  applyViewport();
}

function layoutState(): LayoutState {
  return {
    path:
      state.page ??
      (state.selectedId === undefined ? '/' : `/${state.viewMode}/${state.selectedId}`),
    storyId: state.selectedId,
    viewMode: state.viewMode,
    singleStory: false,
    index: state.index.entries,
    layout: {
      isFullscreen: state.fullscreen,
      panelPosition: state.panelPosition,
      showNav: state.sidebarOpen,
      showPanel: state.panelOpen,
      showToolbar: state.toolbarOpen,
    },
  };
}

/** `layoutCustomisations.<key>(state, defaultValue)`, or the default. */
function customised(key: 'showSidebar' | 'showToolbar' | 'showPanel', shown: boolean): boolean {
  const fn = getConfig().layoutCustomisations?.[key];
  if (fn === undefined) return shown;
  try {
    return fn(layoutState(), shown) ?? shown;
  } catch (error) {
    console.error(`[soroe] layoutCustomisations.${key} failed`, error);
    return shown;
  }
}

/** What is actually shown: the user's toggles, then `layoutCustomisations`. */
export function shownParts(): { sidebar: boolean; panel: boolean; toolbar: boolean } {
  return {
    sidebar: customised('showSidebar', state.sidebarOpen && !state.fullscreen),
    panel: customised(
      'showPanel',
      state.panelOpen && !state.fullscreen && state.viewMode !== 'docs',
    ),
    toolbar: customised('showToolbar', state.toolbarOpen),
  };
}

/** After the part with the focus was hidden: on to the button that shows it again. */
function rescueFocus(from: Element | null, shown: ReturnType<typeof shownParts>): void {
  if (!shown.sidebar && sidebar.contains(from)) {
    const [button] = toolbar.querySelectorAll('button');
    if (showSidebar.checkVisibility()) showSidebar.focus();
    else button?.focus();
  }
  if (!shown.panel && panel.contains(from))
    toolbar.querySelector<HTMLElement>(`[aria-label^="${t('Toggle addons panel')}"]`)?.focus();
}

export function applyLayout(app: App): void {
  const shown = shownParts();
  const focused = document.activeElement;
  toggleClass(root, s['no-sidebar'], !shown.sidebar);
  toggleClass(root, s['no-panel'], !shown.panel);
  toggleClass(root, s['no-toolbar'], !shown.toolbar);
  toggleClass(root, s['panel-right'], state.panelPosition === 'right');
  // Its button is hidden by the config; full screen keeps the canvas clear all the same
  const noButton = getConfig().toolbar?.['sidebar']?.hidden === true;
  toggleClass(root, s['no-sidebar-tool'], noButton && !state.fullscreen);
  // Neither the handle nor the button where they could not show the sidebar
  const allowed = customised('showSidebar', true);
  sidebarResizer.hidden = state.fullscreen || !allowed;
  // shell.module.css shows it only where no toolbar button does the same
  showSidebar.hidden = shown.sidebar || !allowed;
  // In a narrow window the sidebar lies over the rest, which would hide what has the focus there
  for (const el of [mainEl, root.querySelector<HTMLElement>(`.${s['page']}`)])
    if (el !== null) el.inert = shown.sidebar && isNarrow();
  syncNavValue();
  syncPanelValue();
  app.renderToolbar();
  rescueFocus(focused, shown);
  syncA11y(app);
}

let sentA11y: boolean | undefined;

/**
 * Tells the preview whether to run axe: only while the Accessibility tab is visible, so the
 * ~680 KB axe-core chunk is not downloaded for a plain visit. `force` re-sends to a new preview.
 */
export function syncA11y(app: App, force = false): void {
  const enabled = shownParts().panel && state.viewMode === 'story' && state.activePanel === 'a11y';
  if (!force && enabled === sentA11y) return;
  sentA11y = enabled;
  app.post({ type: 'setA11y', enabled });
}

export function toggleSidebar(app: App): void {
  // Full screen hides the sidebar whatever its own state is: showing it leaves full screen
  state.sidebarOpen = state.fullscreen || !state.sidebarOpen;
  state.fullscreen = false;
  storeSidebarOpen();
  applyLayout(app);
}

/** For the buttons that are gone once the sidebar is there: the focus moves into it. */
export function revealSidebar(app: App): void {
  toggleSidebar(app);
  sidebar.focus();
}

export function togglePanel(app: App): void {
  state.panelOpen = !state.panelOpen;
  store.set('panelOpen', state.panelOpen);
  applyLayout(app);
}

export function toggleFullscreen(app: App): void {
  state.fullscreen = !state.fullscreen;
  applyLayout(app);
}

export function toggleToolbar(app: App): void {
  state.toolbarOpen = !state.toolbarOpen;
  store.set('toolbarOpen', state.toolbarOpen);
  applyLayout(app);
}

export function togglePanelPosition(app: App): void {
  state.panelPosition = state.panelPosition === 'bottom' ? 'right' : 'bottom';
  store.set('panelPosition', state.panelPosition);
  state.panelOpen = true;
  store.set('panelOpen', true);
  applyLayout(app);
}

export function exitFullscreen(app: App): void {
  if (!state.fullscreen) return;
  state.fullscreen = false;
  applyLayout(app);
}

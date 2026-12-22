/** Theme, viewport, zoom and the sidebar / panel / fullscreen toggles. */
import { toggleClass } from '#ui';

import { themeToCssVars, toTheme } from '../../theming';
import { viewportSize } from '../addons';
import type { App } from './app';
import type { LayoutState } from './managerConfig';
import { storeSidebarOpen } from './narrow';
import { syncNavValue } from './navSize';
import { getConfig } from './registry';
import { config, state, store } from './state';
import {
  app as root,
  canvas,
  frameWrap,
  iframe,
  renderBrand,
  showSidebar,
  sidebar,
  sidebarResizer,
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

/** Sizes the canvas from `globals.viewport` + `parameters.viewport` (Storybook 9 shape). */
export function applyViewport(): void {
  const docs = state.viewMode === 'docs';
  const globals = { ...state.globals, ...state.storyGlobals };
  const size = docs ? undefined : viewportSize(globals, state.parameters);
  toggleClass(canvas, s['is-fixed'], size !== undefined);
  if (size === undefined) {
    const pct = docs ? '100%' : `${100 / state.zoom}%`;
    frameWrap.style.width = '';
    frameWrap.style.height = '';
    iframe.style.width = pct;
    iframe.style.height = pct;
  } else {
    frameWrap.style.width = `${size.w * state.zoom}px`;
    frameWrap.style.height = `${size.h * state.zoom}px`;
    iframe.style.width = `${size.w}px`;
    iframe.style.height = `${size.h}px`;
  }
  iframe.style.transform = state.zoom === 1 || docs ? '' : `scale(${state.zoom})`;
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

export function applyLayout(app: App): void {
  const shown = shownParts();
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
  syncNavValue();
  app.renderToolbar();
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

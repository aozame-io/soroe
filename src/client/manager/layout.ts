/** Theme, viewport, zoom and the sidebar / panel / fullscreen toggles. */
import { themeToCssVars, toTheme } from '../../theming';
import type { App } from './app';
import { getConfig } from './registry';
import { config, state, store, VIEWPORTS } from './state';
import { app as root, canvas, frameWrap, iframe, renderBrand } from './ui';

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
  html.dataset['theme'] = theme?.base ?? (matchMedia(DARK).matches ? 'dark' : 'light');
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

export function applyViewport(): void {
  const size = VIEWPORTS[state.viewport]?.size;
  const docs = state.viewMode === 'docs';
  const fixed = size !== undefined && !docs;
  canvas.classList.toggle('is-fixed', fixed);
  if (fixed) {
    const [w, hh] = state.rotated ? [size.h, size.w] : [size.w, size.h];
    frameWrap.style.width = `${w * state.zoom}px`;
    frameWrap.style.height = `${hh * state.zoom}px`;
    iframe.style.width = `${w}px`;
    iframe.style.height = `${hh}px`;
  } else {
    const pct = docs ? '100%' : `${100 / state.zoom}%`;
    frameWrap.style.width = '';
    frameWrap.style.height = '';
    iframe.style.width = pct;
    iframe.style.height = pct;
  }
  iframe.style.transform = state.zoom === 1 || docs ? '' : `scale(${state.zoom})`;
}

export function setZoom(z: number): void {
  state.zoom = Math.min(4, Math.max(0.25, Math.round(z * 100) / 100));
  applyViewport();
}

export function setViewport(app: App, viewport: string, rotated = state.rotated): void {
  state.viewport = viewport;
  state.rotated = rotated;
  store.set('viewport', viewport);
  store.set('rotated', rotated);
  applyViewport();
  app.renderToolbar();
}

export function applyLayout(app: App): void {
  root.classList.toggle('no-sidebar', !state.sidebarOpen || state.fullscreen);
  root.classList.toggle(
    'no-panel',
    !state.panelOpen || state.fullscreen || state.viewMode === 'docs',
  );
  app.renderToolbar();
  syncA11y(app);
}

let sentA11y: boolean | undefined;

/**
 * Tells the preview whether to run axe: only while the Accessibility tab is visible, so the
 * ~680 KB axe-core chunk is not downloaded for a plain visit. `force` re-sends to a new preview.
 */
export function syncA11y(app: App, force = false): void {
  const enabled =
    state.panelOpen &&
    !state.fullscreen &&
    state.viewMode === 'story' &&
    state.activePanel === 'a11y';
  if (!force && enabled === sentA11y) return;
  sentA11y = enabled;
  app.post({ type: 'setA11y', enabled });
}

export function toggleSidebar(app: App): void {
  state.sidebarOpen = !state.sidebarOpen;
  store.set('sidebarOpen', state.sidebarOpen);
  applyLayout(app);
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

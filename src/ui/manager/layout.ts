/** Theme, viewport, zoom and the sidebar / panel / fullscreen toggles. */
import { hasClass, toggleClass } from '#ui';

import { viewportSize } from '../../shared/viewport/options';
import { themeSizeVars, themeToCssVars } from '../../theming';
import { addFonts } from '../common/fonts';
import { t } from '../common/i18n';
import type { App } from './app';
import { shownZoom } from './canvas/canvasSize';
import { heldPanel, holdParts, letPartsGo } from './canvas/steadyParts';
import { showViewport } from './canvas/viewportResize';
import type { LayoutState } from './managerConfig';
import { hasBottomBar, isNarrow, isSlim, storeOpen } from './narrow';
import { onRight, syncPanelValue } from './panels/panelSize';
import { getConfig, registry } from './registry';
import { DARK, docsColors, lightShade, uiTheme } from './settings/uiMode';
import { syncNavValue } from './sidebar/navSize';
import { showLogoInTab } from './sidebar/tabIcon';
import { config, state, store } from './state';
import { withoutStory } from './storyOnly';
import { drawToolbarOnce } from './toolbar/toolbarOnce';
import {
  app as root,
  bottomBar,
  isCanvasBlank,
  main as mainEl,
  panel,
  renderBrand,
  showSidebar,
  sidebar,
  sidebarResizer,
  toolbar,
} from './ui';

import s from './shell.module.css';

let themed: string[] = [];

/** Docs pages follow: the mode, and of a pair of themes the one shown. */
function sendCanvasColors(app: App): void {
  app.post({ type: 'setColorMode', ...docsColors() });
}

/**
 * Applies the user's choice of light or dark and `addons.setConfig({ theme })`. Without either the
 * UI follows the OS setting, like Storybook's default "normal" theme.
 */
export function applyTheme(app: App): void {
  addFonts();
  const html = document.documentElement;
  themed.forEach((k) => {
    html.style.removeProperty(k);
  });
  themed = [];
  const { mode, theme } = uiTheme();
  html.dataset['soroeTheme'] = mode;
  if (lightShade() === 'white') html.dataset['soroeLight'] = 'white';
  else delete html.dataset['soroeLight'];
  // For the first paint of the next visit (../../managerHtml.ts)
  store.set('shownMode', mode);
  sendCanvasColors(app);
  if (theme !== undefined) {
    const touch = matchMedia('(pointer: coarse)').matches;
    const vars = { ...themeToCssVars(theme), ...themeSizeVars(theme, touch) };
    Object.entries(vars).forEach(([k, v]) => {
      html.style.setProperty(k, v);
      themed.push(k);
    });
  }
  renderBrand({
    title: theme?.brandTitle ?? config.title,
    url: theme?.brandUrl,
    image: theme?.brandImage,
    target: theme?.brandTarget,
  });
  showLogoInTab(theme?.brandImage);
}

/** Draws the colors again when something else than the user's choice changes them. */
export function watchSystemTheme(app: App): void {
  registry().sendCanvasColors = () => sendCanvasColors(app);
  matchMedia(DARK).addEventListener('change', () => applyTheme(app));
}

/** Sizes the canvas from `globals.viewport` + `parameters.viewport` (Storybook 9 shape). */
export function applyViewport(): void {
  const globals = { ...state.globals, ...state.storyGlobals };
  showViewport(state.viewMode === 'docs' ? undefined : viewportSize(globals, state.parameters));
}

const ZOOM_STEP = 1.25;

/** The next zoom in or out from the one on screen, or with `0` back to where it starts. */
export function stepZoom(by: 1 | 0 | -1): void {
  const from = shownZoom();
  const to = from * ZOOM_STEP ** by;
  // From the scale at which a device fits, the steps would jump over 100%
  const next = (from < 1 && to > 1) || (from > 1 && to < 1) ? 1 : Math.round(to * 100) / 100;
  // A large screen can start below the usual limit
  state.zoom = by === 0 ? undefined : Math.min(4, Math.max(Math.min(0.25, from), next));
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
    panel: customised('showPanel', state.panelOpen && !state.fullscreen && !withoutStory()),
    toolbar: customised('showToolbar', state.toolbarOpen),
  };
}

/** After the part with the focus was hidden: on to the button that shows it again. */
function rescueFocus(from: Element | null, shown: ReturnType<typeof shownParts>): void {
  if (!shown.sidebar && sidebar.contains(from)) {
    const bar = hasBottomBar();
    const [button] = (bar ? bottomBar : toolbar).querySelectorAll('button');
    if (!bar && showSidebar.checkVisibility()) showSidebar.focus();
    else button?.focus();
  }
  if (!shown.panel && panel.contains(from))
    mainEl.parentElement
      ?.querySelector<HTMLElement>(`button[aria-label^="${t('Toggle addons panel')}"]`)
      ?.focus();
}

export function applyLayout(app: App): void {
  const next = shownParts();
  const shown = { ...next, panel: heldPanel() ?? next.panel };
  const focused = document.activeElement;
  toggleClass(root, s['no-sidebar'], !shown.sidebar);
  toggleClass(root, s['no-panel'], !shown.panel);
  toggleClass(root, s['no-toolbar'], !shown.toolbar);
  toggleClass(root, s['panel-right'], onRight());
  toggleClass(root, s['is-narrow'], isNarrow());
  toggleClass(root, s['is-slim'], isSlim());
  toggleClass(root, s['has-bottom-bar'], hasBottomBar());
  // Its button is hidden by the config; full screen keeps the canvas clear all the same
  const noButton = getConfig().toolbar?.['sidebar']?.hidden === true;
  toggleClass(root, s['no-sidebar-tool'], noButton && !state.fullscreen);
  // Neither the handle nor the button where they could not show the sidebar
  const allowed = customised('showSidebar', true);
  sidebarResizer.hidden = state.fullscreen || !allowed;
  // shell.module.css shows it only where no toolbar button does the same
  showSidebar.hidden = shown.sidebar || !allowed;
  // On a phone the sidebar lies over the rest, which would hide what has the focus there
  [mainEl, bottomBar, root.querySelector<HTMLElement>(`.${s['page']}`)].forEach((el) => {
    if (el !== null) el.inert = shown.sidebar && isNarrow();
  });
  syncNavValue();
  syncPanelValue();
  app.renderToolbar();
  rescueFocus(focused, shown);
  syncA11y(app);
}

/** Another story was asked for: the toolbar and the panel wait for it with the canvas (./canvas/steadyParts.ts). */
export function keepParts(app: App): void {
  if (isCanvasBlank() || !state.previewReady) return;
  holdParts(!hasClass(root, s['no-panel']), () => {
    drawToolbarOnce(() => {
      applyLayout(app);
      app.renderPanel();
    });
  });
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
  storeOpen('sidebarOpen');
  applyLayout(app);
}

/** For the buttons that are gone once the sidebar is there: the focus moves into it. */
export function revealSidebar(app: App): void {
  toggleSidebar(app);
  sidebar.focus();
}

/** The reader's own changes of the parts show at once, whatever the canvas waits for. */
export function togglePanel(app: App): void {
  letPartsGo();
  state.panelOpen = !state.panelOpen;
  storeOpen('panelOpen');
  applyLayout(app);
}

export function toggleFullscreen(app: App): void {
  letPartsGo();
  state.fullscreen = !state.fullscreen;
  applyLayout(app);
}

export function toggleToolbar(app: App): void {
  letPartsGo();
  state.toolbarOpen = !state.toolbarOpen;
  store.set('toolbarOpen', state.toolbarOpen);
  applyLayout(app);
}

export function togglePanelPosition(app: App): void {
  letPartsGo();
  state.panelPosition = state.panelPosition === 'bottom' ? 'right' : 'bottom';
  store.set('panelPosition', state.panelPosition);
  state.panelOpen = true;
  storeOpen('panelOpen');
  applyLayout(app);
}

export function exitFullscreen(app: App): void {
  if (!state.fullscreen) return;
  letPartsGo();
  state.fullscreen = false;
  applyLayout(app);
}

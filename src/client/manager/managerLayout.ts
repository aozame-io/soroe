/** Layout options of `addons.setConfig()` (Storybook's names). */
import { isNarrow } from './narrow';
import { getConfig, setConfig } from './registry';
import { applyNavSize } from './sidebar/navSize';
import { state, store } from './state';
import { main as mainEl } from './ui';
import type { LayoutParams } from './urlParams';

const unset = (key: Parameters<typeof store.get>[0]): boolean => store.get(key) === undefined;

function size(name: string, stored: string | undefined, fallback: number | undefined): void {
  if (stored !== undefined) mainEl.style.setProperty(name, stored);
  else if (fallback !== undefined) mainEl.style.setProperty(name, `${fallback}px`);
}

/**
 * Applies the config. `initial`: also the defaults of what the user can toggle (`showNav`,
 * `showPanel`, `showToolbar`, `panelPosition`), unless the user changed them before.
 */
export function applyManagerConfig(initial = false): void {
  const c = getConfig();
  applyNavSize(c.navSize);
  size('--panel-h', store.get('panelH'), c.bottomPanelHeight);
  size('--panel-w', store.get('panelW'), c.rightPanelWidth);
  if (!initial) return;
  if (c.showNav !== undefined && unset('sidebarOpen')) state.sidebarOpen = c.showNav;
  if (c.showPanel !== undefined && unset('panelOpen')) state.panelOpen = c.showPanel;
  // As in Storybook, a phone shows the story first
  if (isNarrow()) {
    state.sidebarOpen = false;
    state.panelOpen = false;
  }
  if (c.showToolbar !== undefined && unset('toolbarOpen')) state.toolbarOpen = c.showToolbar;
  if (c.panelPosition !== undefined && unset('panelPosition'))
    state.panelPosition = c.panelPosition;
  if (c.selectedPanel !== undefined && unset('panelTab')) state.panelTab = c.selectedPanel;
}

/**
 * The layout parameters of the URL (`full`, `nav`, `panel`, `addonPanel`, `shortcuts`): they win
 * over the config and the stored layout for this visit, and are not stored.
 */
export function applyUrlLayout(p: LayoutParams): void {
  if (p.full !== undefined) state.fullscreen = p.full;
  if (p.nav !== undefined) state.sidebarOpen = p.nav;
  if (p.panel === false) state.panelOpen = false;
  else if (p.panel !== undefined) state.panelPosition = p.panel;
  // Storybook's own panel ids (`storybook/actions/panel`) name the same built-in panels
  if (p.addonPanel !== undefined)
    state.panelTab = p.addonPanel.replace(
      /^storybook\/(?<id>controls|actions|interactions|a11y)\/panel$/u,
      '$<id>',
    );
  if (p.shortcuts !== undefined) setConfig({ enableShortcuts: p.shortcuts });
}

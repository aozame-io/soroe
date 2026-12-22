/** Layout options of `addons.setConfig()` (Storybook's names) and the panel resizer. */
import { getConfig, setConfig } from './registry';
import { state, store } from './state';
import { app as root, iframe, main as mainEl, resizer } from './ui';
import type { LayoutParams } from './urlParams';

const unset = (key: string): boolean => store.get(key) === undefined;

function size(name: string, stored: unknown, fallback: number | undefined): void {
  if (typeof stored === 'string' && stored !== '') mainEl.style.setProperty(name, stored);
  else if (fallback !== undefined) mainEl.style.setProperty(name, `${fallback}px`);
}

/**
 * Applies the config. `initial`: also the defaults of what the user can toggle (`showNav`,
 * `showPanel`, `showToolbar`, `panelPosition`), unless the user changed them before.
 */
export function applyManagerConfig(initial = false): void {
  const c = getConfig();
  if (c.navSize !== undefined) root.style.setProperty('--sidebar-w', `${c.navSize}px`);
  size('--panel-h', store.get('panelH'), c.bottomPanelHeight);
  size('--panel-w', store.get('panelW'), c.rightPanelWidth);
  if (!initial) return;
  if (c.showNav !== undefined && unset('sidebarOpen')) state.sidebarOpen = c.showNav;
  if (c.showPanel !== undefined && unset('panelOpen')) state.panelOpen = c.showPanel;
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

/** Same width as in styles.css: a narrow window shows the panel below the canvas anyway. */
const NARROW = '(max-width: 760px)';

function move(ev: PointerEvent): void {
  const rect = mainEl.getBoundingClientRect();
  if (state.panelPosition === 'right' && !matchMedia(NARROW).matches) {
    const width = Math.min(rect.width - 160, Math.max(200, rect.right - ev.clientX));
    mainEl.style.setProperty('--panel-w', `${width}px`);
  } else {
    const height = Math.min(rect.height - 120, Math.max(80, rect.bottom - ev.clientY));
    mainEl.style.setProperty('--panel-h', `${height}px`);
  }
}

export function listenToResizer(): void {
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
}

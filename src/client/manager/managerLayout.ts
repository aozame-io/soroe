/** Layout options of `addons.setConfig()` (Storybook's names) and the panel resizer. */
import { getConfig } from './registry';
import { state, store } from './state';
import { app as root, iframe, main as mainEl, resizer } from './ui';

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

function move(ev: PointerEvent): void {
  const rect = mainEl.getBoundingClientRect();
  if (state.panelPosition === 'right') {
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

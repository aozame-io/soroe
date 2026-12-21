/** Layout options of `addons.setConfig()` (Storybook's names) and the panel resizer. */
import { getConfig } from './registry';
import { state, store } from './state';
import { app as root, iframe, main as mainEl, resizer } from './ui';

/** `bottom` or `right`: what the user picked last (Alt+D), else the config, else bottom. */
export function panelPosition(): 'bottom' | 'right' {
  const stored = store.get('panelPosition');
  if (stored === 'bottom' || stored === 'right') return stored;
  return getConfig().panelPosition ?? 'bottom';
}

export function setPanelPosition(position: 'bottom' | 'right'): void {
  store.set('panelPosition', position);
  applyManagerConfig();
}

function size(name: string, stored: unknown, fallback: number | undefined): void {
  if (typeof stored === 'string' && stored !== '') mainEl.style.setProperty(name, stored);
  else if (fallback !== undefined) mainEl.style.setProperty(name, `${fallback}px`);
}

/** `initial`: also apply `showNav` / `showPanel` (only at start, so later toggles stick). */
export function applyManagerConfig(initial = false): void {
  const c = getConfig();
  root.classList.toggle('no-toolbar', c.showToolbar === false);
  root.classList.toggle('panel-right', panelPosition() === 'right');
  if (c.navSize !== undefined) root.style.setProperty('--sidebar-w', `${c.navSize}px`);
  size('--panel-h', store.get('panelH'), c.bottomPanelHeight);
  size('--panel-w', store.get('panelW'), c.rightPanelWidth);
  if (initial && c.showNav !== undefined) state.sidebarOpen = c.showNav;
  if (initial && c.showPanel !== undefined) state.panelOpen = c.showPanel;
  if (store.get('panelTab') === undefined && c.selectedPanel !== undefined)
    state.panelTab = c.selectedPanel;
}

function move(ev: PointerEvent): void {
  const rect = mainEl.getBoundingClientRect();
  if (panelPosition() === 'right') {
    const width = Math.min(rect.width - 160, Math.max(160, rect.right - ev.clientX));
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
        const right = panelPosition() === 'right';
        store.set(
          right ? 'panelW' : 'panelH',
          mainEl.style.getPropertyValue(right ? '--panel-w' : '--panel-h'),
        );
        iframe.style.pointerEvents = '';
      },
      { once: true },
    );
  });
}

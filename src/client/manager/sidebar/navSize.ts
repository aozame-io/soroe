/** Width of the sidebar: the one the user dragged it to, else `navSize` of the config. */
import { hasClass } from '#ui';

import { state, store } from '../state';
import { panel, app as root, sidebarResizer } from '../ui';

import s from '../shell.module.css';

// Storybook's limits
export const MIN_NAV = 240;
const MIN_CONTENT = 100;
const MIN_BOTTOM_PANEL = 360;
/** Same as `--sidebar-w` in styles.css. */
export const DEFAULT_NAV = 300;

let width = DEFAULT_NAV;

/** Width of the sidebar while it is open. */
export const navWidth = (): number => width;

/** The widest the sidebar gets: the canvas and the panel next to it keep some room. */
export function maxNavWidth(): number {
  let panelWidth = 0;
  if (!hasClass(root, s['no-panel']))
    panelWidth =
      state.panelPosition === 'right' ? panel.getBoundingClientRect().width : MIN_BOTTOM_PANEL;
  return Math.max(0, globalThis.innerWidth - MIN_CONTENT - panelWidth);
}

/** Tells assistive technology the current width (0 while the sidebar is hidden). */
export function syncNavValue(): void {
  const shown = !hasClass(root, s['no-sidebar']);
  sidebarResizer.setAttribute('aria-valuenow', String(shown ? Math.round(width) : 0));
  sidebarResizer.setAttribute('aria-valuemax', String(maxNavWidth()));
}

export function setNavWidth(px: number): void {
  width = px;
  root.style.setProperty('--sidebar-w', `${px}px`);
  syncNavValue();
}

export function applyNavSize(configured: number | undefined): void {
  const stored = store.get('navSize');
  setNavWidth(typeof stored === 'number' ? stored : (configured ?? DEFAULT_NAV));
}

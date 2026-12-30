/** Width of the sidebar: the one the user dragged it to, else `navSize` of the config. */
import { hasClass } from '#ui';

import { isSlim } from '../narrow';
import { onRight } from '../panels/panelSize';
import { store } from '../state';
import { panel, app as root, sidebarResizer } from '../ui';

import s from '../shell.module.css';

// Storybook's limits
export const MIN_NAV = 240;
const MIN_CONTENT = 100;
/** In a slim window: the toolbar and the settings pages still fit (shell.module.css too). */
const MIN_SLIM_CONTENT = 180;
const MIN_BOTTOM_PANEL = 360;
/** Same as `--sidebar-w` in shell.module.css. */
export const DEFAULT_NAV = 330;

let width = DEFAULT_NAV;

/** Width of the sidebar while it is open. */
export const navWidth = (): number => width;

/**
 * The widest the sidebar gets: the canvas and the panel next to it keep some room. A slim window has
 * none to keep for the panel, or the sidebar could not be dragged there.
 */
export function maxNavWidth(): number {
  const content = isSlim() ? MIN_SLIM_CONTENT : MIN_CONTENT;
  let panelWidth = 0;
  if (!hasClass(root, s['no-panel'])) {
    if (onRight()) panelWidth = panel.getBoundingClientRect().width;
    else if (!isSlim()) panelWidth = MIN_BOTTOM_PANEL;
  }
  return Math.max(MIN_NAV, globalThis.innerWidth - content - panelWidth);
}

/** Tells assistive technology the current width (0 while the sidebar is hidden). */
export function syncNavValue(): void {
  const shown = !hasClass(root, s['no-sidebar']);
  const max = maxNavWidth();
  sidebarResizer.setAttribute(
    'aria-valuenow',
    String(shown ? Math.round(Math.min(width, max)) : 0),
  );
  sidebarResizer.setAttribute('aria-valuemax', String(max));
}

export function setNavWidth(px: number): void {
  width = px;
  root.style.setProperty('--sidebar-w', `${px}px`);
  syncNavValue();
}

export function applyNavSize(configured: number | undefined): void {
  setNavWidth(store.get('navSize') ?? configured ?? DEFAULT_NAV);
}

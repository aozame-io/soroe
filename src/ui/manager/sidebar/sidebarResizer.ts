/**
 * The handle on the edge of the sidebar. It behaves like Storybook's: drag it to resize, drag it to
 * the edge of the window to hide the sidebar (and back to show it), or focus it and use the arrow
 * keys (Shift for bigger steps), Home (hide) and End (widest). While the sidebar is hidden, a button
 * takes its place.
 */
import { toggleClass } from '#ui';

import type { App } from '../app';
import { applyLayout, revealSidebar } from '../layout';
import { storeOpen } from '../narrow';
import { getConfig } from '../registry';
import { state, store } from '../state';
import { app as root, showSidebar, sidebarResizer as handle } from '../ui';
import { DEFAULT_NAV, maxNavWidth, MIN_NAV, navWidth, setNavWidth } from './navSize';

import s from '../shell.module.css';

/** Dragged this close to the edge of the window, the sidebar hides. */
const SNAP = 30;
/** How much the sidebar resists being dragged below its minimum width. */
const STIFFNESS = 0.9;
const STEP = 10;
const BIG_STEP = 50;

function setOpen(app: App, open: boolean): void {
  if (state.sidebarOpen === open) return;
  state.sidebarOpen = open;
  applyLayout(app);
}

function save(): void {
  store.set('navSize', navWidth());
  storeOpen('sidebarOpen');
}

function dragTo(app: App, x: number): void {
  setOpen(app, x > SNAP);
  if (x <= SNAP) return;
  setNavWidth(x <= MIN_NAV ? x + (MIN_NAV - x) * STIFFNESS : Math.min(x, maxNavWidth()));
}

function startDrag(app: App, e: PointerEvent): void {
  if (e.button !== 0) return;
  e.preventDefault();
  handle.setPointerCapture(e.pointerId);
  toggleClass(root, s['is-resizing-sidebar'], true);
  const before = navWidth();
  const drag = new AbortController();
  const { signal } = drag;
  const end = (): void => {
    drag.abort();
    toggleClass(root, s['is-resizing-sidebar'], false);
    // Hidden: it opens again at the width it had before the drag
    setNavWidth(state.sidebarOpen ? Math.max(MIN_NAV, navWidth()) : before);
    save();
  };
  handle.addEventListener('pointermove', (ev) => dragTo(app, ev.clientX), { signal });
  handle.addEventListener('pointerup', end, { signal });
  handle.addEventListener('pointercancel', end, { signal });
}

/** The width a key asks for (0 hides the sidebar), or `undefined` for other keys. */
function widthForKey(e: KeyboardEvent): number | undefined {
  if (e.altKey || e.ctrlKey || e.metaKey) return undefined;
  const step = e.shiftKey ? BIG_STEP : STEP;
  const current = state.sidebarOpen ? navWidth() : 0;
  const max = maxNavWidth();
  switch (e.key) {
    case 'ArrowRight': {
      return Math.min(max, Math.max(MIN_NAV, current + step));
    }
    case 'ArrowLeft': {
      const next = Math.min(max, current - step);
      return next < MIN_NAV ? 0 : next;
    }
    case 'Home': {
      return 0;
    }
    case 'End': {
      return max;
    }
    default: {
      return undefined;
    }
  }
}

/** Wide enough for long names, where the window has the room. */
const WIDE_NAV = 480;
const wideNav = (): number => Math.min(WIDE_NAV, maxNavWidth());

export const isNavWide = (): boolean => state.sidebarOpen && navWidth() >= wideNav();

/** Without dragging: a wide sidebar, or back to the usual width. */
export function toggleWideNav(app: App): void {
  setNavWidth(isNavWide() ? (getConfig().navSize ?? DEFAULT_NAV) : wideNav());
  setOpen(app, true);
  save();
}

export function listenToSidebarResizer(app: App): void {
  showSidebar.addEventListener('click', () => {
    revealSidebar(app);
  });
  handle.addEventListener('pointerdown', (e) => startDrag(app, e));
  handle.addEventListener('keydown', (e) => {
    const width = widthForKey(e);
    if (width === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    if (width > 0) setNavWidth(width);
    setOpen(app, width > 0);
    save();
  });
}

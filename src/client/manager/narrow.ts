/**
 * Whether the window is a phone's, upright or on its side: the sidebar lies over the canvas there, and
 * the bar at the bottom (./bottomBar.tsx) opens it and the addon panel. layout.ts tells the styles.
 * On a computer the sidebar stays on the left, however narrow the window is.
 */
import { state, store } from './state';

/** A phone on its side is wide, but too low for a toolbar, a canvas and a panel on top of each other. */
const NARROW =
  '(max-width: 760px) and (pointer: coarse), (max-height: 500px) and (pointer: coarse)';
const ON_ITS_SIDE = '(max-height: 500px) and (min-width: 560px) and (pointer: coarse)';
/** Any window without the room for a panel beside the canvas and the sidebar. */
const SLIM = '(max-width: 760px)';

export const isNarrow = (): boolean => matchMedia(NARROW).matches;

/** A phone on its side: the panel goes beside the canvas. */
export const isOnItsSide = (): boolean => matchMedia(ON_ITS_SIDE).matches;

/** The panel goes below the canvas, wherever the user put it. */
export const isSlim = (): boolean => matchMedia(SLIM).matches;

export function onNarrowChange(narrow: () => void, rest: () => void): void {
  matchMedia(NARROW).addEventListener('change', narrow);
  matchMedia(ON_ITS_SIDE).addEventListener('change', rest);
  matchMedia(SLIM).addEventListener('change', rest);
}

/** The bar at the bottom is there: not in full screen, which keeps the canvas clear. */
export const hasBottomBar = (): boolean => isNarrow() && !state.fullscreen;

/** Remembers whether a part is open. Not in a narrow window: a wide one keeps its own state. */
export function storeOpen(key: 'sidebarOpen' | 'panelOpen'): void {
  if (!isNarrow()) store.set(key, state[key]);
}

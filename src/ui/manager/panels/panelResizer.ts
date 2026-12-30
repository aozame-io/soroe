/**
 * The handle between the canvas and the addon panel: drag it, or focus it and use the arrow keys
 * (Shift for bigger steps), Home (smallest) and End (largest). `toggleLargePanel` does without
 * either, for the menu.
 */
import type { App } from '../app';
import { togglePanel } from '../layout';
import { state } from '../state';
import { iframe, main as mainEl, resizer } from '../ui';
import {
  isPanelLarge,
  limits,
  onRight,
  savePanelSize,
  setPanelSize,
  syncPanelValue,
} from './panelSize';

const STEP = 10;
const BIG_STEP = 50;

function onMove(e: PointerEvent): void {
  const { right, bottom } = mainEl.getBoundingClientRect();
  setPanelSize(onRight() ? right - e.clientX : bottom - e.clientY);
}

function startDrag(e: PointerEvent): void {
  e.preventDefault();
  resizer.setPointerCapture(e.pointerId);
  iframe.style.pointerEvents = 'none';
  const drag = new AbortController();
  const { signal } = drag;
  const end = (): void => {
    drag.abort();
    savePanelSize();
    iframe.style.pointerEvents = '';
  };
  resizer.addEventListener('pointermove', onMove, { signal });
  resizer.addEventListener('pointerup', end, { signal });
  resizer.addEventListener('pointercancel', end, { signal });
}

function onKey(e: KeyboardEvent): void {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const { size, min, max } = limits();
  const step = e.shiftKey ? BIG_STEP : STEP;
  const [larger, smaller] = onRight() ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  const to = { [larger]: size + step, [smaller]: size - step, Home: min, End: max }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  e.stopPropagation();
  setPanelSize(to);
  savePanelSize();
}

export function listenToResizer(): void {
  resizer.addEventListener('pointerdown', startDrag);
  resizer.addEventListener('keydown', onKey);
  resizer.addEventListener('focus', syncPanelValue);
}

/** Without dragging: the panel at more than half of the window, or back at its usual size. */
export function toggleLargePanel(app: App): void {
  const large = isPanelLarge();
  if (!state.panelOpen) togglePanel(app);
  if (large) mainEl.style.removeProperty(onRight() ? '--panel-w' : '--panel-h');
  else setPanelSize(limits().room * 0.6);
  syncPanelValue();
  savePanelSize();
}

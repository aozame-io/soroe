/** Size of the addon panel: the height below the canvas, or the width on the right. */
import { isNarrow, isOnItsSide, isSlim } from '../narrow';
import { state, store } from '../state';
import { main as mainEl, panel, resizer } from '../ui';

/**
 * On a phone its own shape decides: below the canvas, or beside it when the phone is on its side. On a
 * computer the user does, where the window has the room.
 */
export const onRight = (): boolean =>
  isNarrow() ? isOnItsSide() : state.panelPosition === 'right' && !isSlim();

type Limits = { size: number; min: number; max: number; room: number };

/** The size of the panel now, across the handle, and what the canvas leaves for it. */
export function limits(): Limits {
  const area = mainEl.getBoundingClientRect();
  const { width, height } = panel.getBoundingClientRect();
  return onRight()
    ? { size: width, min: 270, max: Math.max(270, area.width - 160), room: area.width }
    : { size: height, min: 80, max: Math.max(80, area.height - 120), room: area.height };
}

/** Tells assistive technology which way the handle moves and where it is. */
export function syncPanelValue(): void {
  const { size, min, max } = limits();
  resizer.ariaOrientation = onRight() ? 'vertical' : 'horizontal';
  resizer.ariaValueMin = String(min);
  resizer.ariaValueMax = String(Math.round(max));
  resizer.ariaValueNow = String(Math.round(size));
}

export function setPanelSize(to: number): void {
  const { min, max } = limits();
  const size = Math.min(max, Math.max(min, to));
  mainEl.style.setProperty(onRight() ? '--panel-w' : '--panel-h', `${String(size)}px`);
  syncPanelValue();
}

export function savePanelSize(): void {
  store.set('panelH', mainEl.style.getPropertyValue('--panel-h'));
  store.set('panelW', mainEl.style.getPropertyValue('--panel-w'));
}

/** Whether the panel takes at least half of the window. */
export function isPanelLarge(): boolean {
  const { size, room } = limits();
  return state.panelOpen && size >= room / 2;
}

import type { Globals, Parameters } from '../../types';
/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { backgroundColor, backgroundGlobal, backgroundsDisabled, gridCellSize } from '../addons';

export function mustFind(selector: string, parent: ParentNode = document): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`web-catalog: ${selector} is missing from iframe.html`);
  return el;
}

export function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

export function showError(errorEl: HTMLElement, e: unknown): Error {
  const err = toError(e);
  errorEl.hidden = false;
  mustFind('.wc-error-message', errorEl).textContent = err.message;
  mustFind('.wc-error-stack', errorEl).textContent = err.stack ?? '';
  return err;
}

/** Built-in globals, as in Storybook: `backgrounds` (`{ value, grid }`) and `outline`. */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  document.body.style.background = backgroundColor(globals, parameters) ?? '';
  document.body.classList.toggle('wc-outline', globals['outline'] === true);
  const grid = backgroundGlobal(globals).grid && !backgroundsDisabled(parameters);
  document.body.classList.toggle('wc-grid', grid);
  document.body.style.setProperty('--wc-grid-size', `${String(gridCellSize(parameters))}px`);
}

export function setLayout(layout: unknown): void {
  document.body.dataset['layout'] = typeof layout === 'string' ? layout : 'padded';
}

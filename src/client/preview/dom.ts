/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { isRecord, stringOr } from '../../guards';
import { applyLocale } from '../../i18n';
import type { Globals, Parameters } from '../../types';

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

function backgroundValue(globals: Globals, parameters: Parameters): string {
  const param = isRecord(parameters['backgrounds']) ? parameters['backgrounds'] : {};
  if (param['disable'] === true) return '';
  const name = stringOr(globals['backgrounds']) ?? stringOr(param['default']);
  if (name === undefined) return '';
  const values = Array.isArray(param['values']) ? param['values'] : [];
  const match: unknown = values.find((v: unknown) => isRecord(v) && v['name'] === name);
  return (isRecord(match) ? stringOr(match['value']) : undefined) ?? name;
}

/** Built-in globals: `backgrounds`, `outline`, `grid`, `locale`. */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  document.body.style.background = backgroundValue(globals, parameters);
  document.body.classList.toggle('wc-outline', globals['outline'] === true);
  document.body.classList.toggle('wc-grid', globals['grid'] === true);
  applyLocale(globals, parameters);
}

export function setLayout(layout: unknown): void {
  document.body.dataset['layout'] = typeof layout === 'string' ? layout : 'padded';
}

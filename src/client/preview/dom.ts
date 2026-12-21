/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { isRecord, stringOr } from '../../guards';
import { toTheme } from '../../theming';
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

let features: Record<string, boolean> = {};

/** `features` from the config: `backgrounds: false` / `outline: false` turn those globals off. */
export function setFeatures(next: Record<string, boolean>): void {
  features = next;
}

/** Built-in globals: `backgrounds`, `outline`, `grid`. */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  const backgrounds = features['backgrounds'] !== false;
  document.body.style.background = backgrounds ? backgroundValue(globals, parameters) : '';
  document.body.classList.toggle(
    'wc-outline',
    features['outline'] !== false && globals['outline'] === true,
  );
  document.body.classList.toggle('wc-grid', backgrounds && globals['grid'] === true);
}

export function setLayout(layout: unknown): void {
  document.body.dataset['layout'] = typeof layout === 'string' ? layout : 'padded';
}

const DOCS_VARS = [
  '--docs-text',
  '--docs-muted',
  '--docs-border',
  '--docs-accent',
  '--docs-content-bg',
  '--docs-hover-bg',
  '--docs-bg',
];

function docsThemeOf(annotations: unknown): unknown {
  const params = isRecord(annotations) ? annotations['parameters'] : undefined;
  const docs = isRecord(params) ? params['docs'] : undefined;
  return isRecord(docs) ? docs['theme'] : undefined;
}

/**
 * `parameters.docs.theme` (a theme from `web-catalog/theming`) colors docs pages. Like Storybook,
 * docs stay light unless a theme is set, whatever the catalog UI uses. Later layers win.
 */
export function applyDocsTheme(el: HTMLElement, ...layers: unknown[]): void {
  const theme = toTheme(layers.map((l) => docsThemeOf(l)).findLast((t) => t !== undefined));
  const vars: Record<string, string> =
    theme === undefined
      ? {}
      : {
          '--docs-text': theme.textColor,
          '--docs-muted': theme.textMutedColor,
          '--docs-border': theme.appBorderColor,
          '--docs-accent': theme.colorSecondary,
          '--docs-content-bg': theme.appContentBg,
          '--docs-hover-bg': theme.appHoverBg,
          '--docs-bg': theme.appContentBg,
        };
  for (const k of DOCS_VARS) el.style.removeProperty(k);
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.style.colorScheme = theme?.base ?? '';
}

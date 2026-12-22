/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { unwrapFactory } from '../../factoryTags';
import { isRecord } from '../../guards';
import { themes, themeToCssVars, toTheme } from '../../theming';
import type { Globals, Parameters } from '../../types';
import { backgroundColor, backgroundGlobal, backgroundsDisabled, gridCellSize } from '../addons';
import type { ViewMode } from '../channel';
import { plainText } from './plainText';
import { applyVision } from './vision';

export function mustFind(selector: string, parent: ParentNode = document): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`soroe: ${selector} is missing from iframe.html`);
  return el;
}

export function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

/** Shows the error in place of the story, and returns what it shows. */
export function showError(errorEl: HTMLElement, e: unknown): { message: string; stack: string } {
  const err = toError(e);
  const message = plainText(err.message);
  const stack = plainText(err.stack ?? '');
  errorEl.hidden = false;
  mustFind('#error-message', errorEl).textContent = message;
  mustFind('#error-stack', errorEl).textContent = stack;
  return { message, stack };
}

let features: Record<string, boolean> = {};

/**
 * Storybook 11's `features` as its preview sees them (`globalThis.FEATURES`) with nothing configured.
 * Renderers read some of them, e.g. the web components `render` binds `*-slot` / `*-attr` args only
 * with `docgenServer`.
 */
const STORYBOOK_FEATURES: Readonly<Record<string, boolean>> = {
  actions: true,
  backgrounds: true,
  componentsManifest: true,
  controls: true,
  docgenServer: true,
  highlight: true,
  interactions: true,
  measure: true,
  outline: true,
  viewport: true,
};

/** `features` from the config: `backgrounds: false` / `outline: false` turn those globals off. */
export function setFeatures(next: Record<string, boolean>): void {
  features = next;
  Reflect.set(globalThis, 'FEATURES', { ...STORYBOOK_FEATURES, ...next });
}

/** Built-in globals, as in Storybook: `backgrounds` (`{ value, grid }`), `outline` and `vision`. */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  const backgrounds = features['backgrounds'] !== false;
  document.body.style.background = backgrounds ? (backgroundColor(globals, parameters) ?? '') : '';
  document.body.toggleAttribute(
    'data-soroe-outline',
    features['outline'] !== false && globals['outline'] === true,
  );
  const grid = backgrounds && backgroundGlobal(globals).grid && !backgroundsDisabled(parameters);
  document.body.toggleAttribute('data-soroe-grid', grid);
  const cell = `${String(gridCellSize(parameters))}px`;
  if (grid) document.body.style.setProperty('background-size', `${cell} ${cell}`, 'important');
  applyVision(globals['vision']);
}

const LAYOUTS = ['centered', 'fullscreen', 'padded'];

/**
 * `parameters.layout` → Storybook's body classes (`sb-main-padded`...), which projects' CSS may
 * target too. Docs pages are fullscreen; `'none'` (or an unknown name) leaves the body unstyled.
 */
function setLayout(layout: unknown): void {
  const name = typeof layout === 'string' ? layout : 'padded';
  document.body.dataset['layout'] = name;
  const applied = name === 'docs' ? 'fullscreen' : name;
  for (const l of LAYOUTS) document.body.classList.toggle(`sb-main-${l}`, l === applied);
}

let shown: string | undefined;

/** Lays the page out. Another story or docs page starts at its top; the same one stays in place. */
export function startPage(view: ViewMode, id: string, layout: unknown): void {
  setLayout(layout);
  if (shown === `${view}:${id}`) return;
  shown = `${view}:${id}`;
  document.documentElement.scrollTop = 0;
  document.documentElement.scrollLeft = 0;
}

function docsThemeOf(value: unknown): unknown {
  const annotations = unwrapFactory(value);
  const params = isRecord(annotations) ? annotations['parameters'] : undefined;
  const docs = isRecord(params) ? params['docs'] : undefined;
  return isRecord(docs) ? docs['theme'] : undefined;
}

/** Everything a theme can set: with fonts of its own, which the base themes leave to the stylesheet. */
const THEME_VARS = Object.keys(
  themeToCssVars({ ...themes.light, fontBase: 'inherit', fontCode: 'inherit' }),
);

/**
 * `parameters.docs.theme` (a theme from `@soroe/soroe/theming`) colors docs pages. Like Storybook,
 * docs stay light unless a theme is set, whatever the catalog UI uses. Later layers win.
 */
export function applyDocsTheme(el: HTMLElement, ...layers: unknown[]): void {
  const theme = toTheme(layers.map((l) => docsThemeOf(l)).findLast((t) => t !== undefined));
  for (const k of THEME_VARS) el.style.removeProperty(k);
  if (theme === undefined) delete el.dataset['soroeTheme'];
  else {
    el.dataset['soroeTheme'] = theme.base;
    for (const [k, v] of Object.entries(themeToCssVars(theme))) el.style.setProperty(k, v);
  }
  el.style.colorScheme = theme?.base ?? '';
}

const TYPING = /^(?:INPUT|TEXTAREA|SELECT)$/u;

/** Keys pressed there are text, not shortcuts. */
export function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || TYPING.test(target.tagName));
}

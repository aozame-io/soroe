/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { THEME_GLOBAL } from '../../addons/themes/shared';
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

/** `globals.backgrounds` on the page of a story, or on the box of one on a docs page. */
export function applyBackground(el: HTMLElement, globals: Globals, parameters: Parameters): void {
  const on = features['backgrounds'] !== false;
  el.style.background = on ? (backgroundColor(globals, parameters) ?? '') : '';
  const grid = on && backgroundGlobal(globals).grid && !backgroundsDisabled(parameters);
  el.toggleAttribute('data-soroe-grid', grid);
  const cell = `${String(gridCellSize(parameters))}px`;
  if (grid) el.style.setProperty('background-size', `${cell} ${cell}`, 'important');
}

/** Whether the components are in a theme that is called dark: its other names are the project's own. */
export const isDarkTheme = ({ [THEME_GLOBAL]: theme }: Globals): boolean =>
  typeof theme === 'string' && theme.toLowerCase() === 'dark';

/** Built-in globals, as in Storybook: `backgrounds` (`{ value, grid }`), `outline` and `vision`. */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  applyBackground(document.body, globals, parameters);
  document.documentElement.toggleAttribute('data-soroe-dark', isDarkTheme(globals));
  document.body.toggleAttribute(
    'data-soroe-outline',
    features['outline'] !== false && globals['outline'] === true,
  );
  applyVision(globals['vision']);
}

/** The same on a docs page, where the background is behind each story, not behind the text. */
export function applyDocsGlobals(globals: Globals): void {
  applyGlobals({ ...globals, [THEME_GLOBAL]: undefined }, { backgrounds: { disable: true } });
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

const TYPING = /^(?:INPUT|TEXTAREA|SELECT)$/u;

/** Keys pressed there are text, not shortcuts. */
export function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || TYPING.test(target.tagName));
}

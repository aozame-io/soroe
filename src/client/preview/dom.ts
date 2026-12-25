/** DOM helpers of the preview iframe (error overlay, layout, globals that act on the page). */
import { errorArtSvg } from '#ui/errorArt';

import { THEME_GLOBAL } from '../../addons/themes/shared';
import type { Globals, Parameters } from '../../types';
import { backgroundColor, backgroundGlobal, backgroundsDisabled, gridSettings } from '../addons';
import type { ToManager, ViewMode } from '../channel';
import { plainText } from './plainText';
import { playRunning } from './play/going';
import { applyVision } from './vision';

export function mustFind(selector: string, parent: ParentNode = document): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (el === null) throw new Error(`soroe: ${selector} is missing from iframe.html`);
  return el;
}

export function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

/** The link names a story that the catalog does not have (any more). Nothing broke, so it shows no stack. */
export class StoryNotFoundError extends Error {
  override name = 'StoryNotFoundError';
  constructor(id: string) {
    super(`Story "${id}" not found. It may have been renamed or removed.`);
  }
}

/** What the screen says above the message, for a story that is missing and for one that threw. */
const ERROR_SCREENS = {
  missing: {
    art: 'notFound',
    title: 'Story not found',
    hint: 'Choose another one in the sidebar, or check the id in the address.',
  },
  unloaded: {
    art: 'loadFailed',
    title: 'The story could not be loaded',
    hint: 'One of its files did not come. The connection may have failed, or the catalog was published again after this page was opened: reload the page to get the new one.',
  },
  thrown: {
    art: 'serverError',
    title: 'Failed to render story',
    hint: 'The story threw this error while it was drawn. Fix it and save: the page draws it again.',
  },
} as const;

/** What Chrome, Firefox and Safari say when the file of an `import()` does not come. */
const NOT_FETCHED = /dynamically imported module|Importing a module script failed/u;

const screenOf = (err: Error): keyof typeof ERROR_SCREENS => {
  if (err instanceof StoryNotFoundError) return 'missing';
  return err.name === 'TypeError' && NOT_FETCHED.test(err.message) ? 'unloaded' : 'thrown';
};

/** Loads the whole catalog again: the canvas alone would ask for the same files. */
function reloadCatalog(): void {
  try {
    globalThis.parent.location.reload();
  } catch {
    globalThis.location.reload(); // composed into a catalog of another origin
  }
}

/** The button under the hint of a story whose file did not come. */
function reloadButton(): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'error-reload';
  button.textContent = 'Reload the page';
  button.addEventListener('click', reloadCatalog);
  return button;
}

/** Shows the error in place of the story, and returns what it shows. */
export function showError(errorEl: HTMLElement, e: unknown): { message: string; stack: string } {
  const err = toError(e);
  const message = plainText(err.message);
  const stack = plainText(err.stack ?? '');
  const kind = screenOf(err);
  const isMissing = kind === 'missing';
  const screen = ERROR_SCREENS[kind];
  errorEl.hidden = false;
  if (isMissing) errorEl.dataset['missing'] = '';
  else delete errorEl.dataset['missing'];
  // A page of a project (`--preview-url`) or of an older build may have only the two boxes
  const art = errorEl.querySelector('#error-art');
  if (art !== null) art.innerHTML = errorArtSvg(screen.art);
  const title = errorEl.querySelector('h1');
  if (title !== null) title.textContent = screen.title;
  const hint = errorEl.querySelector('#error-hint');
  if (hint !== null) hint.textContent = screen.hint;
  errorEl.querySelector('#error-reload')?.remove();
  if (kind === 'unloaded') hint?.after(reloadButton());
  mustFind('#error-message', errorEl).textContent = message;
  const stackEl = mustFind('#error-stack', errorEl);
  stackEl.textContent = stack;
  stackEl.hidden = kind !== 'thrown' || stack === '';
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

const GRID_PROPERTIES = ['background-size', 'background-position', 'background-image'];

const gridLine = (alpha: number, turn: string): string =>
  `linear-gradient(${turn}rgba(130, 130, 130, ${String(alpha)}) 1px, transparent 1px)`;
const square = (px: number): string => `${String(px)}px ${String(px)}px`;

/** Fine lines for every cell and stronger ones every `cellAmount` cells, as Storybook draws them. */
function drawGrid(el: HTMLElement, parameters: Parameters, docs: boolean): void {
  const { cellSize, cellAmount, opacity, offsetX, offsetY } = gridSettings(parameters, docs);
  const sizes = [cellSize * cellAmount, cellSize * cellAmount, cellSize, cellSize];
  const images = [
    gridLine(opacity, ''),
    gridLine(opacity, '90deg, '),
    gridLine(opacity / 2, ''),
    gridLine(opacity / 2, '90deg, '),
  ];
  const at = `${String(offsetX)}px ${String(offsetY)}px`;
  el.style.setProperty('background-size', sizes.map(square).join(', '), 'important');
  el.style.setProperty('background-position', sizes.map(() => at).join(', '), 'important');
  el.style.setProperty('background-image', images.join(', '), 'important');
}

/** `globals.backgrounds` on the page of a story, or on the box of one on a docs page (`docs`). */
export function applyBackground(
  el: HTMLElement,
  globals: Globals,
  parameters: Parameters,
  docs = false,
): void {
  const on = features['backgrounds'] !== false;
  GRID_PROPERTIES.forEach((property) => {
    el.style.removeProperty(property);
  });
  el.style.background = on ? (backgroundColor(globals, parameters) ?? '') : '';
  const grid = on && backgroundGlobal(globals).grid && !backgroundsDisabled(parameters);
  el.toggleAttribute('data-soroe-grid', grid);
  if (grid) drawGrid(el, parameters, docs);
}

/** Whether the components are in a theme that is called dark: its other names are the project's own. */
export const isDarkTheme = ({ [THEME_GLOBAL]: theme }: Globals): boolean =>
  typeof theme === 'string' && theme.toLowerCase() === 'dark';

/** `lang` for what is written in the language of `value` (`parameters.htmlLang`, `docs.lang`). */
export function setLang(el: Element | null, value: unknown): void {
  if (typeof value === 'string' && value !== '') el?.setAttribute('lang', value);
  else el?.removeAttribute('lang');
}

/**
 * Built-in globals, as in Storybook: `backgrounds` (`{ value, grid }`), `outline` and `vision`.
 * `parameters.htmlLang` goes on the story's root, as there.
 */
export function applyGlobals(globals: Globals, parameters: Parameters = {}): void {
  applyBackground(document.body, globals, parameters);
  setLang(document.querySelector('#storybook-root'), parameters['htmlLang']);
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
  LAYOUTS.forEach((l) => {
    document.body.classList.toggle(`sb-main-${l}`, l === applied);
  });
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

/**
 * The key was pressed where text is written, so it is no shortcut. Inside a shadow root the event
 * reaches the page with the host as its target: the first of its path is the element itself.
 */
function isTyping(event: Event): boolean {
  const target = event.composedPath()[0] ?? event.target;
  return target instanceof HTMLElement && (target.isContentEditable || TYPING.test(target.tagName));
}

/** Forwards keyboard shortcuts to the manager when the focus is inside the iframe. */
export function forwardShortcuts(post: (msg: ToManager) => void): void {
  document.addEventListener('keydown', (e) => {
    // Keys that a play function presses are part of the story, not the user's shortcuts
    if (isTyping(e) || (!e.isTrusted && playRunning())) return;
    post({
      type: 'shortcut',
      key: e.key,
      code: e.code,
      shift: e.shiftKey,
      alt: e.altKey,
      meta: e.metaKey || e.ctrlKey,
    });
  });
}

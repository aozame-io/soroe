/**
 * What the page around puts into the page in a frame: CSS, the colors and sizes of the theme, and
 * functions to run there. Three ways lead in, and each page has exactly one: HTML is written with it,
 * a page the app can read gets it into its document, and any other page is asked over the link and
 * takes only what it said it takes (`connectParent({ takes })`).
 */
import type { FrameMethods } from './frameCalls';

/** A function with its arguments, as the text that runs in the page inside. Made by `frameScript`. */
export type FrameScript = { readonly code: string };

/** What a page lets the page around put into it. */
export type FrameTakes = 'css' | 'theme' | 'scripts';

/** What the page around wants in the page inside. `theme` is CSS already (themeText). */
export type FrameInjection = {
  css?: string | undefined;
  theme?: string | undefined;
  scripts?: readonly FrameScript[] | undefined;
};

/** The names the page around calls over the link. No method of an app is to begin like these. */
export const INJECT = { css: 'soroe:css', theme: 'soroe:theme', run: 'soroe:run' } as const;

/**
 * The text of a call. The function goes as its source, so it sees nothing of where it was written:
 * no imports, no variables around it, only its arguments, which go as JSON.
 */
export function codeOf(run: (...args: never[]) => unknown, args: readonly unknown[]): string {
  // `undefined` alone is no JSON; inside a list it is `null`, as everywhere in JSON
  return `(${String(run)})(...${JSON.stringify(args)})`;
}

/**
 * A function to run in the page inside, with its arguments: `frameScript((name: string) => { document.title = name; }, title)`.
 * It is written in the app, so TypeScript checks it and the app's build turns it into JavaScript. It
 * runs in the page inside: `document` is that page, and nothing from around the function is there.
 */
export function frameScript<Args extends readonly unknown[]>(
  run: (...args: Args) => unknown,
  ...args: Args
): FrameScript {
  return { code: codeOf(run, args) };
}

/** Runs the text in a window, and gives what it gives. */
export function runIn(view: { Function: FunctionConstructor }, code: string): unknown {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the text is a call the app wrote (codeOf)
  return (new view.Function(`return ${code}`) as () => unknown)();
}

const MARKED = 'data-soroe-frame';

/** Puts CSS into a document, in place of what was put there before. Without text it is taken away. */
export function putStyle(page: Document, kind: 'css' | 'theme', text: string | undefined): void {
  const old = page.querySelector(`style[${MARKED}="${kind}"]`);
  if (text === undefined || text === '') {
    old?.remove();
    return;
  }
  if (old !== null) {
    if (old.textContent !== text) old.textContent = text;
    return;
  }
  const style = page.createElement('style');
  style.setAttribute(MARKED, kind);
  style.textContent = text;
  // The theme first: the page's own CSS and the app's CSS can then use it, and win over it
  const head = page.head as HTMLElement | null;
  (head ?? page.documentElement).insertBefore(
    style,
    kind === 'theme' ? (head?.firstChild ?? null) : null,
  );
}

/** Text inside `<style>` or `<script>` must not end the element: `</` never has to be written so there. */
const inElement = (text: string): string => text.replaceAll('</', String.raw`<\/`);

/** A `<style>` element as text, or nothing where there is no CSS. */
const styleText = (kind: string, text: string | undefined): string =>
  text === undefined || text === '' ? '' : `<style ${MARKED}="${kind}">${inElement(text)}</style>`;

/**
 * HTML with what is put into it. The theme comes first, after the doctype (before it, the page would
 * be laid out as an old one), so that the page's own CSS can use it. The app's CSS comes after the
 * page, as it does in a document, and wins over the page's own; the scripts are last.
 */
export function htmlWith(html: string, { css, theme, scripts = [] }: FrameInjection): string {
  const run = scripts.map(({ code }) => `<script>${inElement(code)}</script>`).join('');
  const doctype = /^\s*<!doctype[^>]*>/iu.exec(html)?.[0] ?? '';
  return (
    doctype + styleText('theme', theme) + html.slice(doctype.length) + styleText('css', css) + run
  );
}

/** The methods a page inside gets for what it takes. They work on the page they are made in. */
export function takenMethods(takes: readonly FrameTakes[]): FrameMethods {
  const methods: Record<string, (text: string) => unknown> = {};
  if (takes.includes('css')) methods[INJECT.css] = (text) => putStyle(document, 'css', text);
  if (takes.includes('theme')) methods[INJECT.theme] = (text) => putStyle(document, 'theme', text);
  if (takes.includes('scripts')) methods[INJECT.run] = (code) => runIn(globalThis, code);
  return methods;
}

/** A list of the CSS object model, read by its numbers: not every such list can be walked over. */
const listIn = (owner: unknown, name: string): unknown[] => {
  const list: unknown =
    typeof owner === 'object' && owner !== null ? Reflect.get(owner, name) : undefined;
  if (typeof list !== 'object' || list === null) return [];
  const length: unknown = Reflect.get(list, 'length');
  return typeof length === 'number'
    ? Array.from({ length }, (_, at) => Reflect.get(list, at) as unknown)
    : [];
};

/** The names of the custom properties that begin with `--soroe-`, from all the CSS a page can read. */
export function tokenNames(page: { styleSheets: unknown }): string[] {
  const names = new Set<string>();
  const walk = (rules: unknown[]): void => {
    rules.forEach((rule) => {
      listIn(rule, 'style').forEach((name) => {
        if (typeof name === 'string' && name.startsWith('--soroe-')) names.add(name);
      });
      walk(listIn(rule, 'cssRules'));
    });
  };
  listIn(page, 'styleSheets').forEach((sheet) => {
    try {
      walk(listIn(sheet, 'cssRules'));
    } catch {
      // CSS from another origin cannot be read: it is not the design system's
    }
  });
  return [...names].toSorted();
}

/** The theme where an element is, as CSS for another page: light or dark, and every token's value there. */
export function themeText(el: Element): string {
  const style = getComputedStyle(el);
  const values = tokenNames(el.ownerDocument)
    .map((name) => [name, style.getPropertyValue(name).trim()])
    .filter(([, value]) => value !== '')
    .map(([name, value]) => `${name}:${value}`);
  const scheme = style.getPropertyValue('color-scheme').trim() || 'normal';
  return `:root{${[`color-scheme:${scheme}`, ...values].join(';')}}`;
}

/**
 * The stylesheets of `next/font/google`, fetched from Google Fonts while the catalog is bundled, as
 * Storybook does: the `@font-face` rules become part of the catalog, and the browser downloads only
 * the font files (from fonts.gstatic.com) whose characters a story shows.
 */
import { join, resolve } from 'node:path';

import { matching } from '../../../shared/docgen/source';
import { isRecord } from '../../../shared/guards';
import { log } from '../../../shared/log';
import { cached } from '../../bundler/compileCache';
import { STORIES_ENV } from '../../bundler/devBunfig';
import { packageDir } from '../../bundler/singleCopy';
import { googleFontsUrl, type FontOptions } from './mocks/font';

/** Google picks the file format from the browser: this one, also sent by Next.js, gets woff2. */
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36';
const TIMEOUT = 3000;
/** Waits before the 2nd, 3rd and 4th attempt (Next.js's). */
const RETRY_AFTER = [100, 200, 400];

/** Fonts imported from `next/font/google` in `source`: `{ Roboto_Mono as Mono }` → `[Roboto_Mono, Mono]`. */
export function googleFontImports(source: string): { font: string; local: string }[] {
  const imports = source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]next\/font\/google['"]/gu);
  const found = new Map<string, { font: string; local: string }>();
  [...imports]
    .flatMap((m) => (m[1] ?? '').split(','))
    .forEach((name) => {
      const [font = '', local = font] = name.trim().split(/\s+as\s+/u);
      if (/^[A-Z]\w*$/u.test(font)) found.set(local, { font, local });
    });
  return [...found.values()];
}

/** The literal argument in `source` that opens at `paren`, `undefined` if it is not a literal. */
function literalArgument(source: string, paren: number): FontOptions | undefined {
  const text = source.slice(paren + 1, matching(source, paren)).trim();
  if (text === '') return {};
  try {
    // An object literal of strings, arrays and booleans is JSON5
    const value: unknown = Bun.JSON5.parse(text.replace(/,$/u, ''));
    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The options of each `const x = Inter({ ... })` in `source`. Next.js only accepts calls written this
 * way, with literal values; others are given as `undefined`.
 */
export function googleFontCalls(source: string, local: string): (FontOptions | undefined)[] {
  const call = new RegExp(
    String.raw`^[ \t]*(?:export\s+)?(?:const|let|var)\s+[\w$]+\s*(?::[^=]+)?=\s*${local}\s*\(`,
    'gmu',
  );
  return [...source.matchAll(call)].map((m) => literalArgument(source, m.index + m[0].length - 1));
}

type UrlBuilder = (font: string, options: FontOptions) => string;

/** `Roboto_Mono` → `Roboto Mono` (the export names of `next/font/google`). */
export function familyOf(exportName: string): string {
  return exportName.replaceAll('_', ' ');
}

const withoutNext: UrlBuilder = (font, options) => googleFontsUrl(familyOf(font), options);

/**
 * Next.js's own check of the options and its URL (it knows each font's weights and axes), which
 * Storybook uses too. Without `next` in the project the URL is made from the options alone.
 */
async function loadUrlBuilder(root: string): Promise<UrlBuilder> {
  const next = packageDir('next', root);
  if (next === undefined) return withoutNext;
  const load = async (file: string, name: string): Promise<(...args: unknown[]) => unknown> => {
    const mod: unknown = await import(
      join(next, 'dist/compiled/@next/font/dist/google', `${file}.js`)
    );
    const fn = isRecord(mod) ? mod[name] : undefined;
    if (typeof fn !== 'function') throw new TypeError(`${file}.js has no ${name}`);
    return (...args) => {
      const result: unknown = Reflect.apply(fn, undefined, args);
      return result;
    };
  };
  try {
    const [validate, axes, url] = await Promise.all([
      load('validate-google-font-function-call', 'validateGoogleFontFunctionCall'),
      load('get-font-axes', 'getFontAxes'),
      load('get-google-fonts-url', 'getGoogleFontsUrl'),
    ]);
    return (font, options) => {
      const call = validate(font, options);
      if (!isRecord(call)) return withoutNext(font, options);
      const { fontFamily, weights, styles, selectedVariableAxes, display } = call;
      const fontAxes = axes(fontFamily, weights, styles, selectedVariableAxes);
      return String(url(fontFamily, fontAxes, display));
    };
  } catch (error) {
    log.warn(`cannot use the font data of this version of Next.js: ${String(error)}`);
    return withoutNext;
  }
}

const builders = new Map<string, Promise<UrlBuilder>>();

/** The Google Fonts stylesheet of a call of `font` (`Roboto_Mono`). Throws on options Next.js refuses. */
export async function stylesheetUrl(
  root: string,
  font: string,
  options: FontOptions,
): Promise<string> {
  let builder = builders.get(root);
  if (builder === undefined) {
    builder = loadUrlBuilder(root);
    builders.set(root, builder);
  }
  return (await builder)(font, options);
}

/** Next.js's own way to test without the network: a module that maps stylesheet URLs to their CSS. */
async function mockedCss(root: string, file: string, url: string): Promise<string> {
  const mod: unknown = await import(resolve(root, file));
  const responses = isRecord(mod) && isRecord(mod['default']) ? mod['default'] : mod;
  const css = isRecord(responses) ? responses[url] : undefined;
  if (typeof css !== 'string') throw new Error(`Missing mocked response for URL: ${url}`);
  return css;
}

async function download(url: string): Promise<string> {
  // oxlint-disable-next-line no-restricted-syntax -- 失敗したら間を空けて順にやり直す
  for (let attempt = 0; ; attempt += 1) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(TIMEOUT),
      });
      if (!res.ok) throw new Error(`status ${String(res.status)}`);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      return await res.text();
    } catch (error) {
      const wait = RETRY_AFTER[attempt];
      if (wait === undefined) throw error;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.sleep(wait);
    }
  }
}

/**
 * The module holding the CSS behind `url`. A build fails without it, as in Next.js and Storybook; the
 * dev server goes on (its page then asks Google Fonts itself), so working offline is possible.
 */
export async function stylesheetModule(root: string, url: string): Promise<string> {
  try {
    const mocks = process.env['NEXT_FONT_GOOGLE_MOCKED_RESPONSES'];
    if (mocks !== undefined && mocks !== '')
      return `export default ${JSON.stringify(await mockedCss(root, mocks, url))};`;
    const { contents } = await cached(root, ['next-font-google', url], async () => ({
      contents: `export default ${JSON.stringify(await download(url))};`,
      loader: 'js',
    }));
    return contents;
  } catch (error) {
    const reason = `cannot fetch ${url} from Google Fonts (${error instanceof Error ? error.message : String(error)})`;
    if (process.env[STORIES_ENV] === undefined)
      throw new Error(
        `next/font/google: ${reason}. Set SOROE_GOOGLE_FONTS=off to build with the fallback fonts.`,
        { cause: error },
      );
    log.warn(reason);
    return 'export default undefined;';
  }
}

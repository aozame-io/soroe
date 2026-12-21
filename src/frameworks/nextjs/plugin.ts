/**
 * Bun bundler plugin that lets Next.js components run in the catalog: `next/*` modules that
 * need the Next.js server or compiler are swapped for small browser versions (`./mocks`).
 *
 * ```toml
 * # bunfig.toml of the Next.js project
 * [serve.static]
 * plugins = ["web-catalog/nextjs/plugin"]
 * env = "NEXT_PUBLIC_*"
 * ```
 *
 * Path aliases (`@/components/...`) come from the project's tsconfig.json and image imports
 * are handled by Bun itself. CSS Modules go through `../../plugins/cssModules` (see there why).
 */
import { dirname, resolve } from 'node:path';

import type { BunPlugin } from 'bun';

import { ownPath } from '../../ownPaths';
import { setupCssModules } from '../../plugins/cssModules';
import { setupSingleCopy } from '../singleCopy';

/** `next/*` module → its stand-in in `./mocks`. */
const MODULES: Record<string, string> = {
  'next/image': 'image',
  'next/legacy/image': 'image',
  'next/link': 'link',
  'next/navigation': 'navigation',
  'next/router': 'router',
  'next/compat/router': 'router',
  'next/head': 'head',
  'next/script': 'script',
  'next/dynamic': 'dynamic',
  'next/headers': 'headers',
  'next/cache': 'cache',
  'next/form': 'form',
  'server-only': 'empty',
  'client-only': 'empty',
};

const FONT_NAMESPACE = 'web-catalog-next-font';
const FONT_FILE = /^(?:\.{1,2}\/)[^'"`]+\.(?:woff2?|ttf|otf|eot)$/u;

/** Names imported from `next/font/google` in `source` (`import { Inter, Roboto_Mono as Mono }`). */
export function googleFontImports(source: string): string[] {
  const names = [
    ...source.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]next\/font\/google['"]/gu),
  ].flatMap((m) => (m[1] ?? '').split(','));
  return [
    ...new Set(
      names
        .map(
          (n) =>
            n
              .trim()
              .split(/\s+as\s+/u)[0]
              ?.trim() ?? '',
        )
        .filter((n) => /^[A-Z]\w*$/u.test(n)),
    ),
  ];
}

/** Relative font paths written in `source` (the `src` of `localFont(...)`). */
export function localFontPaths(source: string): string[] {
  const strings = [...source.matchAll(/(['"`])([^'"`\n]+)\1/gu)].map((m) => m[2] ?? '');
  return [...new Set(strings.filter((s) => FONT_FILE.test(s)))];
}

/** `Roboto_Mono` → `Roboto Mono` (the export names of `next/font/google`). */
export function familyOf(exportName: string): string {
  return exportName.replaceAll('_', ' ');
}

const mock = (name: string): string => ownPath(`#internal/frameworks/nextjs/mocks/${name}`);
const fontModule = JSON.stringify(mock('font'));

function googleModule(source: string): string {
  const load = process.env['WEB_CATALOG_GOOGLE_FONTS'] !== 'off';
  return [
    `import { googleFont } from ${fontModule};`,
    ...googleFontImports(source).map(
      (name) =>
        `export const ${name} = (options = {}) => googleFont(${JSON.stringify(familyOf(name))}, options, ${String(load)});`,
    ),
  ].join('\n');
}

function localModule(source: string, importer: string): string {
  const paths = localFontPaths(source);
  return [
    `import { localFont } from ${fontModule};`,
    ...paths.map((p, i) => `import url${i} from ${JSON.stringify(resolve(dirname(importer), p))};`),
    `const urls = { ${paths.map((p, i) => `${JSON.stringify(p)}: url${i}`).join(', ')} };`,
    'export default (options) => localFont(options, urls);',
  ].join('\n');
}

const nextPlugin: BunPlugin = {
  name: 'web-catalog:nextjs',
  setup(build) {
    setupSingleCopy(build);
    setupCssModules(build);
    const names = Object.keys(MODULES).map((m) => m.replaceAll('/', String.raw`\/`));
    const filter = new RegExp(`^(?:${names.join('|')})(?:\\.js)?$`, 'u');
    build.onResolve({ filter }, ({ path }) => ({
      path: mock(MODULES[path.replace(/\.js$/u, '')] ?? 'empty'),
    }));
    // The exports of `next/font/google` depend on the importing file, so the module is generated per importer
    build.onResolve({ filter: /^next\/font\/(?:google|local)$/u }, ({ path, importer }) => ({
      path: `${path.endsWith('google') ? 'google' : 'local'}:${importer}`,
      namespace: FONT_NAMESPACE,
    }));
    build.onLoad({ filter: /.*/u, namespace: FONT_NAMESPACE }, async ({ path }) => {
      const [kind, ...rest] = path.split(':');
      const importer = rest.join(':');
      const source = await Bun.file(importer).text();
      return {
        contents: kind === 'google' ? googleModule(source) : localModule(source, importer),
        loader: 'js',
        resolveDir: dirname(importer),
      };
    });
  },
};

export default nextPlugin;

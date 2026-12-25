/**
 * Bun bundler plugin that lets Next.js components run in the catalog: `next/*` modules that
 * need the Next.js server or compiler are swapped for small browser versions (`./mocks`).
 *
 * ```toml
 * # bunfig.toml of the Next.js project
 * [serve.static]
 * plugins = ["@soroe/soroe/nextjs/plugin"]
 * env = "NEXT_PUBLIC_*"
 * ```
 *
 * Path aliases (`@/components/...`) come from the project's tsconfig.json and image imports
 * become `{ src, width, height, blurDataURL }` as in Next.js.
 */
import { dirname, join, resolve, sep } from 'node:path';

import type { BunPlugin } from 'bun';

import { pluginRoot } from '../../bundler/pluginRoot';
import { setupSingleCopy } from '../../bundler/singleCopy';
import { isRecord } from '../../guards';
import { log } from '../../log';
import { ownPath, PACKAGE_ROOT } from '../../ownPaths';
import { setSassOptions } from '../../styles/sass';
import {
  familyOf,
  googleFontCalls,
  googleFontImports,
  stylesheetModule,
  stylesheetUrl,
} from './googleFonts';
import { imageSize } from './imageSize';
import { setupMdxImports } from './mdxImports';
import { sheetKey } from './mocks/font';
import type { Settings } from './mocks/settings';
import { nextConfig, nextSettings, type ImageFilter, type NextConfig } from './nextConfig';
import { setupStyledJsx } from './styledJsx';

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
  'next/config': 'config',
  'server-only': 'empty',
  'client-only': 'empty',
};

const FONT_NAMESPACE = 'soroe-next-font';
const FONT_CSS_NAMESPACE = 'soroe-next-font-css';
const FONT_CSS = 'soroe-google-font:';
const IMAGE_NAMESPACE = 'soroe-next-image';
const IMAGE_PREFIX = 'next-image:';
const IMAGE_FILE = /\.(?:png|jpe?g|gif|webp|avif|ico|bmp|svg)$/iu;
const JS_IMPORTS = new Set(['import-statement', 'require-call', 'dynamic-import']);
const OWN_SOURCE = join(PACKAGE_ROOT, 'src') + sep;
/** soroe's own modules (the mocks, renderers...), which keep React's own JSX runtime. */
const isOwnSource = (path: string): boolean => path.startsWith(OWN_SOURCE);
const FONT_FILE = /^(?:\.{1,2}\/)[^'"`]+\.(?:woff2?|ttf|otf|eot)$/u;

/** Relative font paths written in `source` (the `src` of `localFont(...)`). */
export function localFontPaths(source: string): string[] {
  const strings = [...source.matchAll(/(['"`])([^'"`\n]+)\1/gu)].map((m) => m[2] ?? '');
  return [...new Set(strings.filter((s) => FONT_FILE.test(s)))];
}

const mock = (name: string): string => ownPath(`#internal/frameworks/nextjs/mocks/${name}`);
const fontModule = JSON.stringify(mock('font'));

/**
 * The `next/font/google` that `importer` sees: the fonts it imports, each with the stylesheets of
 * its calls (one module per stylesheet, shared by all the files that use the same font).
 */
async function googleModule(source: string, importer: string, root: string): Promise<string> {
  const load = process.env['SOROE_GOOGLE_FONTS'] !== 'off';
  const imports: string[] = [];
  const fonts = new Map<string, string[]>();
  // oxlint-disable-next-line no-restricted-syntax -- the names `css0`, `css1`… follow the order of the source
  for (const { font, local } of googleFontImports(source)) {
    const sheets = fonts.get(font) ?? [];
    fonts.set(font, sheets);
    // oxlint-disable-next-line no-restricted-syntax -- 待つのは最初の 1 回（next の読み込み）だけ
    for (const options of load ? googleFontCalls(source, local) : []) {
      if (options === undefined) {
        log.warn(
          `${importer}: the options of ${local}() are not literal values, so its font is not bundled`,
        );
        continue;
      }
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const url = await stylesheetUrl(root, font, options);
      const name = `css${String(imports.length)}`;
      imports.push(`import ${name} from ${JSON.stringify(`${FONT_CSS}${url}`)};`);
      sheets.push(`${JSON.stringify(sheetKey(options))}: ${name}`);
    }
  }
  return [
    `import { googleFont } from ${fontModule};`,
    ...imports,
    ...[...fonts].map(
      ([font, sheets]) =>
        `export const ${font} = (options = {}) => googleFont(${JSON.stringify(familyOf(font))}, options, ${load ? `{ ${sheets.join(', ')} }` : 'false'});`,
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

/**
 * A static image import as Next.js gives it: `{ src, width, height, blurDataURL }` (Storybook's
 * Next.js framework does the same; `blurDataURL` is the image itself, as there).
 */
async function imageModule(file: string): Promise<string> {
  const size = imageSize(new Uint8Array(await Bun.file(file).arrayBuffer()));
  return [
    `import src from ${JSON.stringify(file)};`,
    `export default { src, height: ${String(size?.height)}, width: ${String(size?.width)}, blurDataURL: src };`,
  ].join('\n');
}

/** The `next.config` values the mocks use (`./mocks/settings`). */
function mockSettings(config: NextConfig): Settings {
  const { basePath, publicRuntimeConfig } = config;
  return {
    basePath: typeof basePath === 'string' ? basePath : '',
    trailingSlash: config['trailingSlash'] === true,
    skipTrailingSlashRedirect: config['skipTrailingSlashRedirect'] === true,
    publicRuntimeConfig: isRecord(publicRuntimeConfig) ? publicRuntimeConfig : undefined,
  };
}

/** Which image files become Next.js's image objects (`nextjs({ image })`, `images.disableStaticImages`). */
export function imageFilter(
  root: string,
  config: NextConfig,
  { includeFiles, excludeFiles }: ImageFilter = {},
): (file: string) => boolean {
  const { images } = config;
  if (isRecord(images) && images['disableStaticImages'] === true) return () => false;
  const matcher = (patterns: string | string[]): ((file: string) => boolean) => {
    // A relative pattern starts at the project root, as in Vite
    const globs = [patterns].flat().map((p) => new Bun.Glob(resolve(root, p)));
    return (file) => globs.some((glob) => glob.match(file));
  };
  const included = includeFiles === undefined ? () => true : matcher(includeFiles);
  const excluded = excludeFiles === undefined ? () => false : matcher(excludeFiles);
  return (file) => included(file) && !excluded(file);
}

const nextPlugin: BunPlugin = {
  name: 'soroe:nextjs',
  setup(build) {
    setupSingleCopy(build);
    const root = pluginRoot(build);
    const config = nextConfig(root);
    if (isRecord(config['sassOptions'])) setSassOptions(root, config['sassOptions']);
    setupStyledJsx(build, root);
    setupMdxImports(build, root);
    const settingsFile = mock('settings');
    build.onLoad({ filter: /[\\/]nextjs[\\/]mocks[\\/]settings\.ts$/u }, ({ path }) =>
      path === settingsFile
        ? {
            contents: `export const settings = ${JSON.stringify(mockSettings(config))};`,
            loader: 'js',
          }
        : undefined,
    );
    const isStaticImage = imageFilter(root, config, nextSettings(root).image);
    const names = Object.keys(MODULES).map((m) => m.replaceAll('/', String.raw`\/`));
    const filter = new RegExp(`^(?:${names.join('|')})(?:\\.js)?$`, 'u');
    build.onResolve({ filter }, ({ path }) => ({
      path: mock(MODULES[path.replace(/\.js$/u, '')] ?? 'empty'),
    }));
    // The project's JSX goes through a runtime that lets async (server) components render anywhere
    build.onResolve({ filter: /^react\/jsx(?:-dev)?-runtime$/u }, ({ importer }) =>
      isOwnSource(importer)
        ? undefined
        : { path: ownPath('#internal/frameworks/nextjs/jsxRuntime') },
    );
    // Image imports from JS become Next.js's static image objects; the module itself imports the file
    build.onResolve({ filter: IMAGE_FILE }, ({ path, importer, kind, resolveDir }) => {
      if (!JS_IMPORTS.has(kind) || importer.startsWith(IMAGE_PREFIX) || isOwnSource(importer))
        return undefined;
      const file = /^(?:\.{1,2}\/|\/)/u.test(path)
        ? resolve(resolveDir, path)
        : // oxlint-disable-next-line node/no-sync -- dev サーバーのプラグインの onResolve は同期で答える
          Bun.resolveSync(path, resolveDir);
      if (!isStaticImage(file)) return undefined;
      return { path: `${IMAGE_PREFIX}${file}`, namespace: IMAGE_NAMESPACE };
    });
    build.onLoad({ filter: /.*/u, namespace: IMAGE_NAMESPACE }, async ({ path }) => {
      const file = path.slice(IMAGE_PREFIX.length);
      return { contents: await imageModule(file), loader: 'js', resolveDir: dirname(file) };
    });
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
        contents:
          kind === 'google'
            ? await googleModule(source, importer, root)
            : localModule(source, importer),
        loader: 'js',
        resolveDir: dirname(importer),
      };
    });
    build.onResolve({ filter: new RegExp(`^${FONT_CSS}`, 'u') }, ({ path }) => ({
      path: path.slice(FONT_CSS.length),
      namespace: FONT_CSS_NAMESPACE,
    }));
    build.onLoad({ filter: /.*/u, namespace: FONT_CSS_NAMESPACE }, async ({ path }) => ({
      contents: await stylesheetModule(root, path),
      loader: 'js',
    }));
  },
};

export default nextPlugin;

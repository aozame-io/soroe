/**
 * Sass (`.scss` / `.sass`), compiled with the project's own `sass-embedded` or `sass`, as Vite does
 * for Storybook. soroe brings no compiler, so a project that has none gets a message saying what to install.
 */
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { isRecord, stringArray, stringOr } from '../guards';
import { findSass, rebaseUrls } from './resolve';

type Syntax = 'scss' | 'indented' | 'css';
type Importer = {
  canonicalize: (
    url: string,
    context: { fromImport: boolean; containingUrl: URL | null },
  ) => URL | null;
  load: (url: URL) => Promise<{ contents: string; syntax: Syntax }>;
};
type SassCompiler = {
  compileStringAsync: (
    source: string,
    options: Record<string, unknown>,
  ) => Promise<{ css: string; loadedUrls: URL[] }>;
};

/** Sass options of the project (Next.js's `sassOptions`), by project root. */
const projectOptions = new Map<string, Record<string, unknown>>();

export function setSassOptions(root: string, options: Record<string, unknown>): void {
  projectOptions.set(root, options);
}

const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const isCompiler = (v: unknown): v is SassCompiler =>
  isRecord(v) && typeof v['compileStringAsync'] === 'function';

async function compilerOf(root: string, file: string): Promise<SassCompiler> {
  for (const name of ['sass-embedded', 'sass']) {
    let path: string;
    try {
      // oxlint-disable-next-line node/no-sync -- 入っているかを順に見るだけ
      path = Bun.resolveSync(name, root);
    } catch {
      continue;
    }
    // oxlint-disable-next-line no-await-in-loop -- 先に見つかった 1 つだけを読む
    const mod: unknown = await import(path);
    if (isCompiler(mod)) return mod;
  }
  throw new Error(`${file} needs Sass: install it with "bun add -d sass"`);
}

const syntaxOf = (path: string): Syntax => {
  const ext = extname(path);
  if (ext === '.sass') return 'indented';
  return ext === '.css' ? 'css' : 'scss';
};

/** sass-loader's `additionalData` (Next.js also calls it `prependData`): source put before every file. */
async function withAdditionalData(
  source: string,
  file: string,
  options: Record<string, unknown>,
): Promise<string> {
  const data = options['prependData'] ?? options['additionalData'];
  if (typeof data === 'string') return `${data}\n${source}`;
  if (typeof data !== 'function') return source;
  const result: unknown = await Reflect.apply(data, undefined, [source, { resourcePath: file }]);
  return stringOr(result, source);
}

/** Compiles the Sass file at `file`; `files` are the ones it loaded besides itself. */
export async function compileSass(
  file: string,
  root: string,
): Promise<{ css: string; files: string[] }> {
  const compiler = await compilerOf(root, file);
  const {
    additionalData: _additional,
    prependData: _prepend,
    includePaths,
    loadPaths,
    importers,
    implementation: _implementation,
    ...options
  } = projectOptions.get(root) ?? {};
  const dir = dirname(file);
  const folders = [...(stringArray(loadPaths) ?? []), ...(stringArray(includePaths) ?? [])].map(
    (folder) => resolve(root, folder),
  );
  const importer: Importer = {
    canonicalize(url, { fromImport, containingUrl }) {
      // Sass has joined a relative path with the URL of the file it is in
      if (url.startsWith('file:')) {
        const path = findSass(fileURLToPath(url), dir, fromImport);
        return path === undefined ? null : pathToFileURL(path);
      }
      if (/^[a-z][\w+.-]*:/iu.test(url)) return null;
      const from = containingUrl === null ? dir : dirname(fileURLToPath(containingUrl));
      const name = decodeURIComponent(url);
      for (const base of [from, ...folders]) {
        const found = findSass(name, base, fromImport);
        if (found !== undefined) return pathToFileURL(found);
      }
      return null;
    },
    async load(url) {
      const path = fileURLToPath(url);
      // `url()`s are written relative to their own file, but land in the CSS of the entry
      const contents = rebaseUrls(await Bun.file(path).text(), dirname(path), dir);
      return { contents, syntax: syntaxOf(path) };
    },
  };
  const source = await withAdditionalData(
    await Bun.file(file).text(),
    file,
    projectOptions.get(root) ?? {},
  );
  const result = await compiler.compileStringAsync(source, {
    ...options,
    syntax: syntaxOf(file),
    url: pathToFileURL(file),
    importer,
    importers: [importer, ...listOf(importers)],
  });
  return {
    css: result.css,
    files: result.loadedUrls
      .filter((u) => u.protocol === 'file:')
      .map((u) => fileURLToPath(u))
      .filter((p) => p !== file),
  };
}

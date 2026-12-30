/** Sass, compiled with the project's own `sass-embedded` or `sass`, as Vite does for Storybook. */
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { isRecord, stringArray, stringOr } from '../../shared/guards';
import { missingCompiler, projectCompiler } from './compilers';
import type { CompiledCss, StyleSource } from './languages';
import { findSass, rebaseUrls } from './resolve';

type Syntax = 'scss' | 'indented' | 'css';
type Importer = {
  canonicalize: (
    url: string,
    context: { fromImport: boolean; containingUrl?: URL | null },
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
const asCompiler = (v: unknown): SassCompiler | undefined => (isCompiler(v) ? v : undefined);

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

export async function compileSass(
  { file, source: text, lang }: StyleSource,
  root: string,
): Promise<CompiledCss> {
  const compiler = await projectCompiler(['sass-embedded', 'sass'], root, asCompiler);
  if (compiler === undefined) throw missingCompiler(file, 'Sass', 'sass');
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
      // Sass before 1.68 does not say which file asks
      const from = containingUrl ? dirname(fileURLToPath(containingUrl)) : dir;
      const name = decodeURIComponent(url);
      // oxlint-disable-next-line no-restricted-syntax -- the first folder that has the file wins, and the rest are not looked at on the disk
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
  const source = await withAdditionalData(text, file, projectOptions.get(root) ?? {});
  const result = await compiler.compileStringAsync(source, {
    ...options,
    syntax: lang === 'sass' ? 'indented' : 'scss',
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

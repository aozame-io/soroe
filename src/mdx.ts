/**
 * MDX docs pages (`*.mdx`). Read statically for the index, and compiled with `@mdx-js/mdx`
 * into the cache dir so that both the dev server and `build` import plain JS.
 * `@mdx-js/mdx` is an optional peer dependency: it is only loaded when the project has `.mdx` files.
 */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { autoTitle, combineTags, DEFAULT_TAGS, sanitize, toId } from './csf';
import { isRecord } from './guards';
import { ownDir } from './ownPaths';
import type { IndexEntry } from './types';

/** Folder of the JSX runtime (`<jsxImportSource>/jsx-runtime`) the compiled MDX imports. */
const JSX_SOURCE = ownDir('#internal/client/mdx/jsx-runtime');
const NAMESPACE_IMPORT =
  /import\s+\*\s+as\s+(?<name>[\w$]+)\s+from\s+(?<q>['"])(?<spec>[^'"]+)\k<q>/gu;
const META = /<Meta\b(?<attrs>[^>]*?)\/?>/u;
const ATTR_STRING = (key: string) => new RegExp(`\\b${key}\\s*=\\s*(?<q>['"])(?<v>.*?)\\k<q>`, 'u');
const ATTR_OF = /\bof\s*=\s*\{\s*(?<name>[\w$]+)\s*\}/u;

export const isMdx = (file: string): boolean => file.endsWith('.mdx');

type MdxInfo = {
  title?: string | undefined;
  name?: string | undefined;
  /** importPath (`./src/...`) of the CSF file named by `<Meta of={...} />`. */
  attached?: string | undefined;
  /** importPaths of the CSF files imported with `import * as X from '...'`. */
  csfImports: string[];
};

async function resolveImport(
  spec: string,
  file: string,
  root: string,
): Promise<string | undefined> {
  if (!spec.startsWith('.')) return undefined;
  try {
    return `./${relative(root, await Bun.resolve(spec, dirname(file))).replaceAll('\\', '/')}`;
  } catch {
    return undefined;
  }
}

/** Reads `<Meta ... />` and the CSF imports without compiling the file. */
export async function analyzeMdx(code: string, file: string, root: string): Promise<MdxInfo> {
  const found = await Promise.all(
    [...code.matchAll(NAMESPACE_IMPORT)].map(async (m) => {
      const { name, spec } = m.groups ?? {};
      if (name === undefined || spec === undefined) return undefined;
      const path = await resolveImport(spec, file, root);
      return path === undefined ? undefined : ([name, path] as const);
    }),
  );
  const imports = new Map(found.filter((x) => x !== undefined));
  const attrs = META.exec(code)?.groups?.['attrs'] ?? '';
  const of = ATTR_OF.exec(attrs)?.groups?.['name'];
  return {
    title: ATTR_STRING('title').exec(attrs)?.groups?.['v'],
    name: ATTR_STRING('name').exec(attrs)?.groups?.['v'],
    attached: of === undefined ? undefined : imports.get(of),
    csfImports: [...new Set(imports.values())],
  };
}

/** Index entry for an MDX page. Attached pages (`<Meta of={Stories} />`) replace that component's autodocs. */
export async function indexMdx(
  file: string,
  config: { root: string; titlePrefix: string },
  stories: IndexEntry[],
): Promise<IndexEntry> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  const info = await analyzeMdx(await Bun.file(file).text(), file, config.root);
  const owner = stories.find((e) => e.type === 'story' && e.importPath === info.attached);
  const name = info.name ?? 'Docs';
  const base = {
    name,
    exportName: '',
    importPath: `./${rel}`,
    type: 'docs' as const,
    tags: combineTags(
      ...DEFAULT_TAGS,
      info.attached === undefined ? 'unattached-mdx' : 'attached-mdx',
    ),
    storiesImports: info.csfImports,
  };
  if (owner !== undefined) {
    const kind = owner.id.slice(0, owner.id.indexOf('--'));
    const docs = stories.find((e) => e.id === `${kind}--docs`);
    return {
      ...base,
      id: `${kind}--${sanitize(name)}`,
      title: owner.title,
      description: docs?.description,
    };
  }
  const title = info.title ?? autoTitle(rel, config.titlePrefix);
  return { ...base, id: toId(title, name), title };
}

type Compile = (
  source: string,
  options: Record<string, unknown>,
) => Promise<{ toString: () => string }>;

let compiler: Promise<Compile> | undefined;
/** Compiled output path → the source it was compiled from (this process only). */
const compiled = new Map<string, string>();

async function loadCompiler(): Promise<Compile> {
  try {
    const mod: unknown = await import('@mdx-js/mdx');
    const compile = isRecord(mod) ? mod['compile'] : undefined;
    if (typeof compile !== 'function') throw new TypeError('no compile export');
    return async (source, options) => {
      const out: unknown = await Reflect.apply(compile, undefined, [source, options]);
      return { toString: () => String(out) };
    };
  } catch (error) {
    throw new Error(
      `MDX docs need @mdx-js/mdx. Install it with "bun add -d @mdx-js/mdx". (${String(error)})`,
      { cause: error },
    );
  }
}

const FILE_URL = /(?<q>["'])(?<url>file:\/\/[^"']+)\k<q>/gu;

const BARE_IMPORT = /(?<head>\bfrom\s*|\bimport\s*)"(?<spec>[^"./][^"]*)"/gu;

/** The compiled page lives outside the project, so packages are resolved from the page's own folder. */
async function resolveBareImports(code: string, fromDir: string): Promise<string> {
  const specs = [...new Set([...code.matchAll(BARE_IMPORT)].map((m) => m.groups?.['spec'] ?? ''))];
  const resolved = new Map(
    await Promise.all(
      specs.map(
        async (spec) => [spec, await Bun.resolve(spec, fromDir).catch(() => spec)] as const,
      ),
    ),
  );
  return code.replaceAll(
    BARE_IMPORT,
    (_m, head: string, spec: string) => `${head}${JSON.stringify(resolved.get(spec) ?? spec)}`,
  );
}

/**
 * Bun's dev server treats everything under node_modules as unchanging, so compiled pages live in the
 * OS temp dir (one folder per project) where edits are picked up by HMR.
 */
function mdxDir(root: string, cacheDir: string): string {
  const inNodeModules = cacheDir.split(/[\\/]/u).includes('node_modules');
  return inNodeModules
    ? join(tmpdir(), 'web-catalog-mdx', Bun.hash(root).toString(36))
    : join(cacheDir, 'mdx');
}

/** Compiles one `.mdx` file into `<cacheDir>/mdx/<rel>.js` and returns that path. */
export async function compileMdx(file: string, root: string, cacheDir: string): Promise<string> {
  const source = await Bun.file(file).text();
  const target = join(mdxDir(root, cacheDir), `${relative(root, file)}.js`);
  // The dev server recompiles on every .mdx change: skip pages whose source did not change.
  if (compiled.get(target) === source && (await Bun.file(target).exists())) return target;
  compiler ??= loadCompiler();
  const compile = await compiler;
  const out = await compile(source, {
    jsxImportSource: JSX_SOURCE,
    baseUrl: pathToFileURL(file).href,
  });
  // baseUrl turns relative imports into file URLs; Bun's bundler wants plain paths.
  const withPaths = out
    .toString()
    .replaceAll(FILE_URL, (_m, q: string, url: string) => `${q}${fileURLToPath(url)}${q}`);
  const code = await resolveBareImports(withPaths, dirname(file));
  await mkdir(dirname(target), { recursive: true });
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
  compiled.set(target, source);
  return target;
}

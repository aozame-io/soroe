/**
 * MDX docs pages (`*.mdx`). Read statically for the index, and compiled with `satteri` (Rust) or
 * `@mdx-js/mdx` into the cache dir so that both the dev server and `build` import plain JS.
 * satteri comes with web-catalog (optional dependency); both are only loaded when the project has `.mdx` files.
 */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { combineTags, DEFAULT_TAGS, sanitize, toId } from './csf';
import { isRecord } from './guards';
import { ownDir } from './ownPaths';
import { type TitleSpec, titleFor } from './storiesSpec';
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

type StoryLookup = { storyOf: Map<string, IndexEntry>; byId: Map<string, IndexEntry> };
/** Every page asks the same entry list: look entries up by key instead of scanning it per page. */
const lookups = new WeakMap<IndexEntry[], StoryLookup>();

function lookupOf(stories: IndexEntry[]): StoryLookup {
  const known = lookups.get(stories);
  if (known !== undefined) return known;
  const storyOf = new Map<string, IndexEntry>();
  const byId = new Map<string, IndexEntry>();
  for (const e of stories) {
    if (e.type === 'story' && !storyOf.has(e.importPath)) storyOf.set(e.importPath, e);
    if (!byId.has(e.id)) byId.set(e.id, e);
  }
  const created = { storyOf, byId };
  lookups.set(stories, created);
  return created;
}

/** Index entry for an MDX page. Attached pages (`<Meta of={Stories} />`) replace that component's autodocs. */
export async function indexMdx(
  file: string,
  config: { root: string; titleSpecs: readonly TitleSpec[] },
  stories: IndexEntry[],
): Promise<IndexEntry> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  const info = await analyzeMdx(await Bun.file(file).text(), file, config.root);
  const { storyOf, byId } = lookupOf(stories);
  const owner = info.attached === undefined ? undefined : storyOf.get(info.attached);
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
    const docs = byId.get(`${kind}--docs`);
    return {
      ...base,
      id: `${kind}--${sanitize(name)}`,
      title: owner.title,
      description: docs?.description,
    };
  }
  const title = info.title ?? titleFor(rel, config.titleSpecs);
  return { ...base, id: toId(title, name), title };
}

/** Turns one MDX page into a JS module whose imports are absolute paths or bare specifiers. */
type Compile = (source: string, file: string) => Promise<string>;
/** @mdx-js/mdx compile options (Storybook's `mdxPluginOptions.mdxCompileOptions`). */
type CompileOptions = Record<string, unknown>;

/** One compiler per options object (the config's, so one per config load). */
const compilers = new WeakMap<CompileOptions, Promise<Compile>>();
const NO_OPTIONS: CompileOptions = {};
/** Compiled output path → the source and options it was compiled from (this process only). */
const compiled = new Map<string, { source: string; options: CompileOptions }>();

const FILE_URL = /(?<q>["'])(?<url>file:\/\/[^"']+)\k<q>/gu;
/** `import` / `export … from` statements at the start of a line. */
const MODULE_SPEC = /^(?<head>(?:import|export)\b[^'";]*?)(?<q>["'])(?<spec>[^"'\n]+)\k<q>/gmu;

const CONTENT_FN = '\nfunction _createMdxContent(';

const fn = (mod: unknown, key: string): ((...args: unknown[]) => unknown) | undefined => {
  const value = isRecord(mod) ? mod[key] : undefined;
  if (typeof value !== 'function') return undefined;
  return (...args) => {
    const out: unknown = Reflect.apply(value, undefined, args);
    return out;
  };
};

/** satteri (Rust): ~30× faster than @mdx-js/mdx with the same output (docs/PLAN.md, MDX). */
function satteri(mdxToJs: (...args: unknown[]) => unknown, _options: CompileOptions): Compile {
  return async (source, file) => {
    const out: unknown = await mdxToJs(source, {
      jsxImportSource: JSX_SOURCE,
      // On by default in satteri; off in @mdx-js/mdx and in Storybook (without remark-gfm).
      features: { gfm: false, frontmatter: false },
    });
    const code = isRecord(out) ? String(out['code']) : '';
    // No baseUrl option: relative imports are resolved against the page here. Only in the module's
    // head (satteri hoists import/export there), so code in a template literal below stays as is.
    const body = code.indexOf(CONTENT_FN);
    const head = body === -1 ? code : code.slice(0, body);
    return (
      head.replaceAll(MODULE_SPEC, (_m, start: string, _q: string, spec: string) => {
        const isRelative = spec.startsWith('./') || spec.startsWith('../');
        return `${start}${JSON.stringify(isRelative ? join(dirname(file), spec) : spec)}`;
      }) + (body === -1 ? '' : code.slice(body))
    );
  };
}

/** @mdx-js/mdx (JS): used when satteri is not installed, or when `mdxPluginOptions` are set. */
function mdxJs(compile: (...args: unknown[]) => unknown, options: CompileOptions): Compile {
  return async (source, file) => {
    const out: unknown = await compile(source, {
      ...options,
      jsxImportSource: JSX_SOURCE,
      baseUrl: pathToFileURL(file).href,
    });
    // baseUrl turns relative imports into file URLs; Bun's bundler wants plain paths.
    return String(out).replaceAll(
      FILE_URL,
      (_m, q: string, url: string) => `${q}${fileURLToPath(url)}${q}`,
    );
  };
}

/** Literal imports, so that tools that follow imports (knip, bundlers) see both packages. */
const IMPORTS = {
  satteri: () => import('satteri'),
  '@mdx-js/mdx': () => import('@mdx-js/mdx'),
} as const;

type Importer = (spec: keyof typeof IMPORTS) => Promise<unknown>;

const COMPILERS = [
  ['satteri', 'mdxToJs', satteri],
  ['@mdx-js/mdx', 'compile', mdxJs],
] as const;

/**
 * satteri if installed, else @mdx-js/mdx. Both are optional peer dependencies.
 * With compile options (Storybook's `mdxPluginOptions.mdxCompileOptions`: remark / rehype plugins…)
 * only @mdx-js/mdx, the compiler those options are written for.
 */
export function loadCompiler(
  options: CompileOptions = {},
  load: Importer = (spec) => IMPORTS[spec](),
): Promise<Compile> {
  const withOptions = Object.keys(options).length > 0;
  return firstCompiler(
    withOptions ? COMPILERS.filter(([spec]) => spec === '@mdx-js/mdx') : COMPILERS,
    load,
    options,
    withOptions
      ? 'mdxPluginOptions need @mdx-js/mdx. Install it with "bun add -d @mdx-js/mdx".'
      : 'MDX docs need an MDX compiler: satteri, installed with web-catalog, could not be loaded. Reinstall without omitting optional dependencies, or add @mdx-js/mdx ("bun add -d @mdx-js/mdx").',
    [],
  );
}

async function firstCompiler(
  candidates: readonly (typeof COMPILERS)[number][],
  load: Importer,
  options: CompileOptions,
  hint: string,
  errors: string[],
): Promise<Compile> {
  const [first, ...rest] = candidates;
  if (first === undefined) throw new Error(`${hint} (${errors.join('; ')})`);
  const [spec, key, wrap] = first;
  try {
    const run = fn(await load(spec), key);
    if (run !== undefined) return wrap(run, options);
    errors.push(`${spec}: no ${key} export`);
  } catch (error) {
    errors.push(`${spec}: ${String(error)}`);
  }
  return firstCompiler(rest, load, options, hint, errors);
}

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
export async function compileMdx(
  file: string,
  root: string,
  cacheDir: string,
  options: CompileOptions = NO_OPTIONS,
): Promise<string> {
  const source = await Bun.file(file).text();
  const target = join(mdxDir(root, cacheDir), `${relative(root, file)}.js`);
  // The dev server recompiles on every .mdx change: skip pages whose source did not change.
  const last = compiled.get(target);
  if (last?.source === source && last.options === options && (await Bun.file(target).exists())) {
    return target;
  }
  const compiler = compilers.get(options) ?? loadCompiler(options);
  compilers.set(options, compiler);
  const code = await resolveBareImports(await (await compiler)(source, file), dirname(file));
  await mkdir(dirname(target), { recursive: true });
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
  compiled.set(target, { source, options });
  return target;
}

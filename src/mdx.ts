/**
 * MDX docs pages (`*.mdx`). Read statically for the index, and compiled by the MDX addon
 * (`@soroe/addon-mdx`: satteri, or @mdx-js/mdx with remark / rehype plugins) into the cache dir
 * so that both the dev server and `build` import plain JS. Without the addon, `.mdx` files are left
 * out of the catalog with a warning, as Storybook does without its docs addon.
 */
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

import { MDX_ADDON, type ResolvedAddon } from './addonResolve';
import { cached } from './compileCache';
import { combineTags, sanitize, toId } from './csf';
import { log } from './log';
import { ownDir, ownPath } from './ownPaths';
import { importPathOf, prefixedTitle, type TitleSpec, titleFor } from './storiesSpec';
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
    return importPathOf(
      relative(root, await Bun.resolve(spec, dirname(file))).replaceAll('\\', '/'),
    );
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

/** What an attached MDX page takes from its CSF file's meta. */
export type MetaFacts = { tags: readonly string[]; description?: string | undefined };

/** Index entry for an MDX page. Attached pages (`<Meta of={Stories} />`) replace that component's autodocs. */
export async function indexMdx(
  file: string,
  config: { root: string; titleSpecs: readonly TitleSpec[] },
  stories: IndexEntry[],
  files: { projectTags: readonly string[]; metas: ReadonlyMap<string, MetaFacts> },
): Promise<IndexEntry> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  const info = await analyzeMdx(await Bun.file(file).text(), file, config.root);
  const { storyOf, byId } = lookupOf(stories);
  const owner = info.attached === undefined ? undefined : storyOf.get(info.attached);
  const meta = info.attached === undefined ? undefined : files.metas.get(info.attached);
  const name = info.name ?? 'Docs';
  const base = {
    name,
    exportName: '',
    importPath: importPathOf(rel),
    type: 'docs' as const,
    // As in Storybook: project tags, then the attached CSF file's meta tags.
    tags: combineTags(
      ...files.projectTags,
      ...(meta?.tags ?? []),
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
      // The meta's JSDoc, as Storybook's csf-plugin hands it to `<Description />`
      description: docs?.description ?? meta?.description,
    };
  }
  const title =
    info.title === undefined
      ? titleFor(rel, config.titleSpecs)
      : prefixedTitle(rel, config.titleSpecs, info.title);
  return { ...base, id: toId(title, name), title };
}

/** Compiles one page (from the MDX addon). Relative imports in the result are absolute paths. */
type Compile = (
  source: string,
  options: { file: string; jsxImportSource: string },
) => Promise<string>;
type MdxAddon = Pick<ResolvedAddon, 'id' | 'mdxCompiler'>;

/** The addon that compiles MDX (Storybook's docs addon plays this part), if one is configured. */
export const mdxAddon = (addons: readonly ResolvedAddon[]): MdxAddon | undefined =>
  addons.find((a) => a.mdxCompiler !== undefined);

/** Projects warned about `.mdx` files without the MDX addon (once per project and process). */
const warnedMdx = new Set<string>();

/** The `.mdx` files among `found`. They need the MDX addon; without it they are left out, as Storybook does without its docs addon. */
export function mdxPages(
  config: { root: string; addons: readonly ResolvedAddon[] },
  found: string[],
): string[] {
  const files = found.filter(isMdx);
  if (files.length === 0 || mdxAddon(config.addons) !== undefined) return files;
  if (!warnedMdx.has(config.root)) {
    warnedMdx.add(config.root);
    log.warn(
      `${files.length} .mdx file(s) left out: MDX pages need the MDX addon ("bun add -d ${MDX_ADDON}", then add '${MDX_ADDON}' to addons).`,
    );
  }
  return [];
}

/** One compiler per addon (the config's, so one per config load). */
const compilers = new WeakMap<MdxAddon, Promise<Compile>>();
/** Compiled output path → the source and addon it was compiled with (this process only). */
const compiled = new Map<string, { source: string; addon: MdxAddon }>();

async function createCompiler(addon: MdxAddon): Promise<Compile> {
  const made: unknown = await addon.mdxCompiler?.();
  if (typeof made !== 'function')
    throw new Error(`${addon.id}: mdxCompiler() returned no compiler`);
  return async (source, options) => {
    const out: unknown = await Reflect.apply(made, undefined, [source, options]);
    return String(out);
  };
}

/** Bare specifiers of `import` / `export … from` statements (not "from" in the page's text). */
const BARE_IMPORT = /^(?<head>(?:import|export)\b[^'";]*?)"(?<spec>[^"./\n][^"\n]*)"/gmu;

/** Storybook's doc blocks modules, which pages written for Storybook import: soroe's blocks. */
const STORYBOOK_BLOCKS = new Set(['@storybook/addon-docs/blocks', '@storybook/blocks']);

/** The compiled page lives outside the project, so packages are resolved from the page's own folder. */

async function resolveBareImports(code: string, fromDir: string): Promise<string> {
  const specs = [...new Set([...code.matchAll(BARE_IMPORT)].map((m) => m.groups?.['spec'] ?? ''))];
  const resolved = new Map(
    await Promise.all(
      specs.map(
        async (spec) =>
          [
            spec,
            STORYBOOK_BLOCKS.has(spec)
              ? ownPath('#internal/client/mdx/blocks')
              : await Bun.resolve(spec, fromDir).catch(() => spec),
          ] as const,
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
    ? join(tmpdir(), 'soroe-mdx', Bun.hash(root).toString(36))
    : join(cacheDir, 'mdx');
}

const configTexts = new Map<string, Promise<string>>();

/**
 * The config file and the project files it imports (remark / rehype plugins written in the
 * project): MDX compile options come from there, so a cached page is found by their text too.
 */
function configText(configFile: string | undefined): Promise<string> {
  if (configFile === undefined) return Promise.resolve('');
  // read again when the config is saved (dev reloads it)
  const key = `${configFile}\0${Bun.file(configFile).lastModified}`;
  let found = configTexts.get(key);
  if (found === undefined) {
    found = (async () => {
      const text = await Bun.file(configFile).text();
      const local = new Bun.Transpiler({ loader: 'ts' })
        .scanImports(text)
        .map((i) => i.path)
        .filter((p) => p.startsWith('.'));
      const texts = await Promise.all(
        local.map(async (spec) => {
          const path = await Bun.resolve(spec, dirname(configFile)).catch(() => undefined);
          return path === undefined ? spec : `${path}\0${await Bun.file(path).text()}`;
        }),
      );
      return [text, ...texts].join('\0');
    })();
    configTexts.set(key, found);
  }
  return found;
}

/** Compiles one `.mdx` file into `<cacheDir>/mdx/<rel>.js` and returns that path. */
export async function compileMdx(
  file: string,
  config: {
    root: string;
    cacheDir: string;
    addons: readonly ResolvedAddon[];
    configFile?: string | undefined;
  },
): Promise<string> {
  const { root, cacheDir } = config;
  const addon = mdxAddon(config.addons);
  if (addon === undefined) {
    throw new Error(
      `${relative(root, file)}: MDX pages need the MDX addon. Install it with "bun add -d ${MDX_ADDON}" and add '${MDX_ADDON}' to addons in soroe.config.ts.`,
    );
  }
  const source = await Bun.file(file).text();
  const target = join(mdxDir(root, cacheDir), `${relative(root, file)}.js`);
  // The dev server recompiles on every .mdx change: skip pages whose source did not change.
  const last = compiled.get(target);
  if (last?.source === source && last.addon === addon && (await Bun.file(target).exists())) {
    return target;
  }
  const { contents: code } = await cached(
    root,
    ['mdx', addon.id, await configText(config.configFile), file, source],
    async () => {
      const compiler = compilers.get(addon) ?? createCompiler(addon);
      compilers.set(addon, compiler);
      const compile = await compiler;
      const js = await compile(source, { file, jsxImportSource: JSX_SOURCE });
      return { contents: await resolveBareImports(js, dirname(file)), loader: 'js' };
    },
  );
  await mkdir(dirname(target), { recursive: true });
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
  compiled.set(target, { source, addon });
  return target;
}

/**
 * MDX docs pages (`*.mdx`). Read statically for the index, and compiled by the MDX addon
 * (`@soroe/addon-mdx`: satteri, or @mdx-js/mdx with remark / rehype plugins) into the cache dir
 * so that both the dev server and `build` import plain JS. Without the addon, `.mdx` files are left
 * out of the catalog with a warning, as Storybook does without its docs addon.
 */
import { mkdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import type { ResolvedAddon } from '../../server/config/addonResolve';
import { combineTags, sanitize, toId } from '../../shared/csf/csf';
import { log } from '../../shared/log';
import { ownDir } from '../../shared/ownPaths';
import type { IndexEntry } from '../../shared/types';
import { cached } from '../bundler/compileCache';
import { watchedDir } from '../bundler/watchedDir';
import { MDX_ADDON } from './mdxAddon';
import { importedPages, resolveBareImports } from './mdxImports';
import { importPathOf, prefixedTitle, type TitleSpec, titleFor } from './storiesSpec';

/** Folder of the JSX runtime (`<jsxImportSource>/jsx-runtime`) the compiled MDX imports. */
const JSX_SOURCE = ownDir('#internal/ui/mdx/jsx-runtime');
/**
 * The name the compiler is given for it. Not the folder itself: a compiler writes the name into
 * the code as it is, and a space or a quote in the path of the project would break the import.
 */
const JSX_NAME = 'soroe-mdx-jsx';
const JSX_IMPORT = new RegExp(`(?<q>["'])${JSX_NAME}/(?<file>jsx-(?:dev-)?runtime)\\k<q>`, 'gu');

/** Points the imports of `JSX_NAME` in compiled MDX at the folder. */
export const ownJsx = (js: string): string =>
  js.replaceAll(JSX_IMPORT, (_m, _q: string, file: string) =>
    JSON.stringify(`${JSX_SOURCE}/${file}`),
  );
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
  stories.forEach((e) => {
    if (e.type === 'story' && !storyOf.has(e.importPath)) storyOf.set(e.importPath, e);
    if (!byId.has(e.id)) byId.set(e.id, e);
  });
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
/** Compiled output path → the source, addon and imported pages it was compiled with (this process only). */
const compiled = new Map<string, { source: string; addon: MdxAddon; pages: string[] }>();

async function createCompiler(addon: MdxAddon): Promise<Compile> {
  const made: unknown = await addon.mdxCompiler?.();
  if (typeof made !== 'function')
    throw new Error(`${addon.id}: mdxCompiler() returned no compiler`);
  return async (source, options) => {
    const out: unknown = await Reflect.apply(made, undefined, [source, options]);
    return String(out);
  };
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

type MdxConfig = {
  root: string;
  cacheDir: string;
  addons: readonly ResolvedAddon[];
  configFile?: string | undefined;
};

const targetOf = (file: string, { cacheDir, root }: MdxConfig): string =>
  join(watchedDir(cacheDir, 'mdx', root), `${relative(root, file)}.js`);

/** Compiles one `.mdx` file into `<cacheDir>/mdx/<rel>.js` and returns that path. */
export async function compileMdx(file: string, config: MdxConfig): Promise<string> {
  await compilePage(file, config, new Set());
  return targetOf(file, config);
}

/** A page and the pages it imports (`import Part from './Part.mdx'`). `seen`: they may import each other. */
async function compilePage(file: string, config: MdxConfig, seen: Set<string>): Promise<void> {
  if (seen.has(file)) return;
  seen.add(file);
  const { root } = config;
  const addon = mdxAddon(config.addons);
  if (addon === undefined) {
    throw new Error(
      `${relative(root, file)}: MDX pages need the MDX addon. Install it with "bun add -d ${MDX_ADDON}" and add '${MDX_ADDON}' to addons in soroe.config.ts.`,
    );
  }
  const source = await Bun.file(file).text();
  const target = targetOf(file, config);
  const compileAll = (pages: string[]) =>
    Promise.all(pages.map((page) => compilePage(page, config, seen)));
  // The dev server recompiles on every .mdx change: skip pages whose source did not change.
  const last = compiled.get(target);
  if (last?.source === source && last.addon === addon && (await Bun.file(target).exists())) {
    await compileAll(last.pages);
    return;
  }
  const { contents } = await cached(
    root,
    ['mdx', addon.id, await configText(config.configFile), file, source],
    async () => {
      const compiler = compilers.get(addon) ?? createCompiler(addon);
      compilers.set(addon, compiler);
      const compile = await compiler;
      const js = await compile(source, { file, jsxImportSource: JSX_NAME });
      return { contents: await resolveBareImports(ownJsx(js), dirname(file)), loader: 'js' };
    },
  );
  const { code, pages } = importedPages(contents, (page) => targetOf(page, config));
  await compileAll(pages);
  await mkdir(dirname(target), { recursive: true });
  const prev = await Bun.file(target)
    .text()
    .catch(() => '');
  if (prev !== code) await Bun.write(target, code);
  compiled.set(target, { source, addon, pages });
}

/**
 * Build-time docgen for JSX components and custom elements: for every story file, the components it imports from the
 * project are read (docgen/react.ts) and their docgen is written to a small module the story's
 * importer loads alongside it. Nothing is added to the component modules themselves, so bundler
 * plugins that read them (Tailwind's) and hot updates are unaffected.
 */
import { mkdir } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';

import type { ResolvedConfig } from '../../server/config/resolvedConfig';
import { ownPath } from '../../shared/ownPaths';
import type { ElementFinder } from './elements';
import { openPackageDocs, type PackageDocs } from './packageCache';
import { packageQueryUrl, prewarm, type PackageQuery } from './packageEndpoint';
import { packageComponentDoc } from './packages';
import { componentDocs, reexportedDocs, type ComponentDoc } from './react';
import { readStory } from './storyComponents';
import { COMPONENT_FILE, importedFiles } from './storyImports';
import type { ComponentDocInfo } from './types';

/** A custom element's docgen, by its tag. */
type ElementDoc = { exported: string; info: ComponentDocInfo };

/** A module's components with docgen; `main`: the export the story file documents. */
type FileDocs = {
  file: string;
  docs: (ComponentDoc | ElementDoc)[];
  main?: string;
  /** The components the meta names (`component`, `subcomponents`): their local name → their export here. */
  named?: ReadonlyMap<string, string>;
  pkg?: boolean;
  /** Custom elements: known by their tag, so the module doesn't import them. */
  elements?: boolean;
  /** Dev: a package component whose docgen the page asks the dev server for (`packageEndpoint`). */
  lazy?: PackageQuery;
};

async function readDocs(file: string): Promise<FileDocs> {
  return { file, docs: componentDocs(await Bun.file(file).text(), file) };
}

function localDocs(file: string, cache: Map<string, Promise<FileDocs>>): Promise<FileDocs> {
  let found = cache.get(file);
  if (found === undefined) {
    found = readDocs(file);
    cache.set(file, found);
  }
  return found;
}

const packageDocs = new Map<string, ComponentDoc | undefined>();

/**
 * Docgen of the components a story file imports from the project, by file, and of the component
 * it documents (and its subcomponents) when a package exports them.
 */
async function storyDocgen(
  root: string,
  story: string,
  cache: Map<string, Promise<FileDocs>>,
  lazy: boolean,
  kept?: PackageDocs,
): Promise<FileDocs[]> {
  const { imports, found, main } = await readStory(root, story);
  const dir = dirname(story);
  const { files, fileOf } = importedFiles(imports, dir, found);
  const docs = await Promise.all(files.map((file) => localDocs(file, cache)));
  const out: FileDocs[] = [];
  let mainLocal: { file: string; exported: string } | undefined;
  const named = new Map<string, Map<string, string>>();
  const read = kept?.doc ?? packageComponentDoc;
  [main, ...found.subcomponents.map((s) => s.local)].forEach((name) => {
    const [local = '', member] = name?.split('.') ?? [];
    const binding = found.bindings.get(local);
    if (binding === undefined || binding.spec.startsWith('/')) return;
    const file = fileOf(binding.spec);
    if (file !== undefined && name === main && member === undefined)
      mainLocal = { file, exported: binding.imported };
    if (file !== undefined && name !== undefined && member === undefined)
      named.set(file, (named.get(file) ?? new Map<string, string>()).set(name, binding.imported));
    if (file !== undefined || binding.spec.startsWith('.')) return;
    if (lazy) {
      const query = {
        spec: binding.spec,
        name: binding.imported,
        member,
        from: relative(root, dir),
      };
      prewarm(root, query);
      out.push({
        file: binding.spec,
        docs: [],
        ...(name === main ? { main: binding.imported } : {}),
        lazy: query,
      });
      return;
    }
    const key = `${binding.spec}\0${binding.imported}\0${member ?? ''}`;
    if (!packageDocs.has(key))
      packageDocs.set(key, read(binding.spec, binding.imported, dir, member));
    const doc = packageDocs.get(key);
    if (doc !== undefined)
      out.push({
        file: binding.spec,
        docs: [doc],
        pkg: true,
        named: new Map([[name ?? '', doc.exported]]),
        ...(name === main ? { main: binding.imported } : {}),
      });
  });
  const own = docs.map(({ file, docs: declared }): FileDocs => {
    const names = [...found.bindings.values()]
      .filter((b) => fileOf(b.spec) === file)
      .map((b) => b.imported);
    const all = [...declared, ...reexportedDocs(names, file, declared)];
    const from: FileDocs = { file, docs: all, named: named.get(file) ?? new Map<string, string>() };
    if (file === mainLocal?.file) from.main = mainLocal.exported;
    return from;
  });
  out.unshift(...own);
  return out.filter((d) => d.docs.length > 0 || d.lazy !== undefined);
}

/** Docgen of the custom elements a story file's meta names. */
async function elementDocs(story: string, find: ElementFinder): Promise<FileDocs[]> {
  const { elementInfo, storyTags } = await import('./elements');
  const { tags } = storyTags(await Bun.file(story).text());
  const docs = tags.flatMap((tag) => {
    const d = find(tag, story);
    return d === undefined ? [] : [{ exported: tag, info: elementInfo(tag, d) }];
  });
  return docs.length === 0 ? [] : [{ file: story, docs, elements: true }];
}

/**
 * The module's code: `[module namespace | null, export name, docgen][]`. A production build
 * imports the component modules, so the docgen is tied to the component objects themselves (names
 * are minified away), and re-exports the story module as `story`, so both end up in one chunk.
 * The dev server only gets names: importing the components or the story from here would turn
 * every edit into a page reload instead of a hot update.
 */
function moduleCode(story: string, files: FileDocs[], linked: boolean): string {
  // a package is imported by name only (a namespace would keep all of it in the bundle)
  const imports = linked
    ? [
        `export * as story from ${JSON.stringify(story)};`,
        ...files.map((f, i) =>
          f.elements === true
            ? ''
            : f.pkg === true
              ? `import { ${f.docs[0]?.exported ?? 'default'} as c${i}_ } from ${JSON.stringify(f.file)};`
              : `import * as c${i} from ${JSON.stringify(f.file)};`,
        ),
      ]
    : [];
  const ns = (f: FileDocs, i: number): string => {
    if (!linked || f.elements === true) return 'null';
    return f.pkg === true ? `{ ${JSON.stringify(f.docs[0]?.exported)}: c${i}_ }` : `c${i}`;
  };
  const rows = files.flatMap((f, i) =>
    f.docs.map(
      (d) =>
        `[${ns(f, i)}, ${JSON.stringify(d.exported)}, ${JSON.stringify(d.info)}${d.exported === f.main ? ', true' : ''}]`,
    ),
  );
  // dev: package docgen is read when a story needs it, not when the server starts
  const lazy = files.flatMap((f, i) =>
    f.lazy === undefined
      ? []
      : [
          `const p${i} = await fetch(${JSON.stringify(packageQueryUrl(f.lazy))}).then((r) => r.json()).catch(() => null);`,
        ],
  );
  const lazyRows = files.flatMap((f, i) =>
    f.lazy === undefined
      ? []
      : [
          `...(p${i} === null ? [] : [[null, ${JSON.stringify(f.lazy.name)}, p${i}${f.main === undefined ? '' : ', true'}]])`,
        ],
  );
  return [
    ...imports,
    ...lazy,
    `export default [\n${[...rows, ...lazyRows].join(',\n')}\n];`,
    '',
  ].join('\n');
}

/**
 * Writes a docgen module for each story file whose imports have components (`linked`: tied to the
 * component modules, for production builds; `find`: the components are custom elements) and returns story file → that module.
 */
export async function writeDocgenModules(
  root: string,
  cacheDir: string,
  storyFiles: readonly string[],
  linked: boolean,
  find?: ElementFinder,
): Promise<Map<string, string>> {
  const cache = new Map<string, Promise<FileDocs>>();
  const out = new Map<string, string>();
  // a build reads the packages' components now: what an earlier run read is used where it still holds
  const kept = linked && find === undefined ? await openPackageDocs(root) : undefined;
  // Every story file's docgen at once (most of it is reading files). Package types are cached as
  // they are read; that cache is filled the same way whoever asks first (docgen/types.ts).
  const docs = await Promise.all(
    storyFiles
      .filter((f) => COMPONENT_FILE.test(f))
      .map(async (story): Promise<[string, FileDocs[]]> => [
        story,
        await (find === undefined
          ? storyDocgen(root, story, cache, !linked, kept)
          : elementDocs(story, find)),
      ]),
  );
  await kept?.save();
  await Promise.all(
    docs.map(async ([story, files]) => {
      if (files.length === 0) return;
      const rel = relative(root, story).replaceAll('\\', '/');
      const dir = linked ? 'docgen-static' : 'docgen';
      const file = join(cacheDir, dir, `${rel.slice(0, -extname(rel).length)}.js`);
      await mkdir(dirname(file), { recursive: true });
      const code = moduleCode(story, files, linked);
      const prev = await Bun.file(file)
        .text()
        .catch(() => '');
      if (prev !== code) await Bun.write(file, code);
      out.set(story, file);
    }),
  );
  return out;
}

/** The preview entry's import of `registerDocgen`, which the importers below call. */
export const DOCGEN_IMPORT = `import { registerDocgen } from ${JSON.stringify(ownPath('#internal/shared/docgen/registry'))};`;

/** The custom elements of a Lit project (read only there). */
export async function litElements(config: ResolvedConfig): Promise<ElementFinder> {
  const { elementFinder } = await import('./elements');
  return elementFinder(config.root, config.preview, config.customElementsManifest);
}

/** Renderers whose components are not JSX functions (Vue's and Svelte's plugins add their own docgen). */
const NO_DOCGEN = new Set(['vue', 'svelte', 'vanilla']);

/**
 * Writes the docgen modules and returns the code of a story file's importer: the story module,
 * with its docgen passed to `registerDocgen` (in the preview entry) — in production through the
 * docgen module, which re-exports the story, in dev loaded beside it.
 */
export async function docgenImporter(
  config: ResolvedConfig,
  storyFiles: readonly string[],
  linked: boolean,
): Promise<(file: string, target: string) => string> {
  const docgen =
    !config.docgen || NO_DOCGEN.has(config.renderer)
      ? new Map<string, string>()
      : await writeDocgenModules(
          config.root,
          config.cacheDir,
          storyFiles,
          linked,
          config.renderer === 'lit' ? await litElements(config) : undefined,
        );
  return (file, target) => {
    const doc = docgen.get(file);
    if (doc === undefined) return `() => import(${JSON.stringify(target)})`;
    if (linked)
      return `() => import(${JSON.stringify(doc)}).then((d) => (registerDocgen(d.story, d.default), d.story))`;
    const both = `Promise.all([import(${JSON.stringify(target)}), import(${JSON.stringify(doc)})])`;
    return `() => ${both}.then(([m, d]) => (registerDocgen(m, d.default), m))`;
  };
}

/**
 * The component a story file documents (its meta's `component`, else the best title match), or the
 * one its meta's `subcomponents` calls `local`, with its docgen and the file or package it comes
 * from: for the components manifest.
 */
export async function documentedComponent(
  root: string,
  story: string,
  cache = new Map<string, Promise<FileDocs>>(),
  local?: string,
): Promise<{ doc: ComponentDoc; file: string } | undefined> {
  const files = await storyDocgen(root, story, cache, false);
  return files
    .flatMap((f) => {
      const exported = local === undefined ? f.main : f.named?.get(local);
      const isIt = (d: FileDocs['docs'][number]): d is ComponentDoc =>
        'name' in d && d.exported === exported;
      const doc = exported === undefined ? undefined : f.docs.find(isIt);
      return doc === undefined ? [] : [{ doc, file: doc.file ?? f.file }];
    })
    .at(0);
}

export type { FileDocs };

/** Builds the story index (`index.json`) by statically scanning CSF files and Markdown pages. */
import { relative } from 'node:path';

import type { ResolvedConfig } from '../../server/config/resolvedConfig';
import {
  combineTags,
  DEFAULT_TAGS,
  sanitize,
  storyNameFromExport,
  testEntry,
  toId,
} from '../../shared/csf/csf';
import { exportedStrings, extractMetaSource, matchStringArray } from '../../shared/csf/csfSource';
import { sortEntriesBy } from '../../shared/csf/storySort';
import { isRecord } from '../../shared/guards';
import { at, noting } from '../../shared/model/notes';
import type { Indexer } from '../../shared/options/define';
import type { IndexEntry, StoryIndex } from '../../shared/types';
import { svelteIndexer } from '../svelteCsf/indexer';
import { analyzeCsf, csfIndexer, titleOf, type CsfFileInfo } from './csfIndexer';
import { applyIndexers, indexWith, type CustomIndex } from './customIndexer';
import {
  emptyGlobNotes,
  findStoryFiles,
  indexMarkdownDocs,
  markdown,
  storyFilesByGlob,
} from './markdownDocs';
import { indexMdx, isMdx, mdxPages, type MetaFacts } from './mdx';
import { shownEntries, shownMarkdown } from './shownTexts';
import { importPathOf, type TitleSpec } from './storiesSpec';

export { analyzeCsf } from './csfIndexer';
export { topLevelProps } from '../../shared/csf/csfObject';
export { extractStorySource } from '../../shared/csf/csfSource';

function entriesForFile(info: CsfFileInfo, rel: string, projectTags: string[]): IndexEntry[] {
  const kind = info.metaId ?? info.title;
  const importPath = importPathOf(rel);
  const base = { title: info.title, importPath };
  const stories = info.stories.flatMap((s): IndexEntry[] => {
    const story: IndexEntry = {
      ...base,
      id: toId(kind, storyNameFromExport(s.exportName)),
      name: s.name,
      exportName: s.exportName,
      type: 'story',
      subtype: 'story',
      tags: combineTags(...projectTags, ...info.tags, ...s.tags),
      description: at(s.exportName, () => markdown(shownMarkdown(s.description))),
    };
    return [story, ...s.tests.map((name) => testEntry(story, name))];
  });
  // As in Storybook, a docs page only when a story ends up tagged `autodocs` (preview, meta or story).
  const docs: IndexEntry[] = stories.some((e) => e.tags.includes('autodocs'))
    ? [
        {
          ...base,
          id: `${sanitize(kind)}--docs`,
          name: 'Docs',
          exportName: '',
          type: 'docs',
          tags: combineTags(...projectTags, ...info.tags, 'autodocs'),
          storiesImports: [],
          description: markdown(shownMarkdown(info.description)),
        },
      ]
    : [];
  return [...docs, ...stories];
}

// The dev server re-indexes on every save; only files whose text changed are analysed again.
type Specs = readonly TitleSpec[];
type Analyzed = {
  code: string;
  key: string;
  entries: IndexEntry[];
  /** The meta's own tags and JSDoc, for MDX pages attached to the file. */
  meta: MetaFacts;
  sources: Record<string, string>;
  /** What was cut in the file. */
  notes: string[];
};
const analyzed = new Map<string, Analyzed>();

/** The stories' source of `file` when the index last read the same text (src/compile/indexer/storySources.ts). */
export function cachedStorySources(file: string, code: string): Record<string, string> | undefined {
  const hit = analyzed.get(file);
  return hit?.code === code ? hit.sources : undefined;
}

function entriesCached(
  code: string,
  file: string,
  rel: string,
  titleSpecs: Specs,
  projectTags: string[],
): Pick<Analyzed, 'entries' | 'meta' | 'notes'> {
  const hit = analyzed.get(file);
  const key = `${rel}\0${JSON.stringify(titleSpecs)}\0${projectTags.join('\0')}`;
  if (hit?.code === code && hit.key === key) return hit;
  const info = analyzeCsf(code, file, rel, titleSpecs);
  const { result: entries, notes } = noting(() => entriesForFile(info, rel, projectTags));
  const sources = Object.fromEntries(
    info.stories.flatMap((st) => (st.source === undefined ? [] : [[st.exportName, st.source]])),
  );
  const meta = {
    tags: info.tags,
    description: noting(() => markdown(shownMarkdown(info.description))).result,
  };
  analyzed.set(file, { code, key, entries, meta, sources, notes });
  return { entries, meta, notes };
}

type CustomHit = CustomIndex & { code: string; key: string; indexer: Indexer };
const customIndexed = new Map<string, CustomHit>();

/** As with CSF files, a file is indexed again only when its text changed. */
async function customCached(
  indexer: Indexer,
  file: string,
  config: ResolvedConfig,
  projectTags: string[],
): Promise<CustomIndex> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  const code = await Bun.file(file).text();
  const key = `${config.root}\0${JSON.stringify(config.titleSpecs)}\0${projectTags.join('\0')}`;
  const hit = customIndexed.get(file);
  if (hit?.code === code && hit.key === key && hit.indexer === indexer) return hit;
  const found = await indexWith(indexer, file, {
    root: config.root,
    projectTags,
    makeTitle: (title) => titleOf(rel, config.titleSpecs, title),
  });
  customIndexed.set(file, { ...found, code, key, indexer });
  return found;
}

/** Files that can hold CSF: read as such when no other indexer matches, whatever their name. */
const SCRIPT = /\.[cm]?[jt]sx?$/u;

/** `metas`: importPath and the meta's own tags and JSDoc (for attached MDX pages). */
type FileResult = {
  entries: IndexEntry[];
  /** What the catalog imports for the file's entries. */
  modules: string[];
  metas: (readonly [string, MetaFacts])[];
  error?: string;
  notes?: string[];
};

const partOf = (value: unknown, name: string): unknown =>
  isRecord(value) || value instanceof Error ? Reflect.get(value, name) : undefined;

/** What Bun's parser says of a syntax error: the first of several, which it throws together. */
function syntaxError(error: unknown): string | undefined {
  const all = partOf(error, 'errors');
  const first: unknown = Array.isArray(all) ? all[0] : error;
  const position = partOf(first, 'position');
  const [line, column, text] = ['line', 'column', 'lineText'].map((n) => partOf(position, n));
  if (typeof line !== 'number' || typeof column !== 'number') return undefined;
  const shown = typeof text === 'string' && text.trim() !== '' ? `\n    ${text.trim()}` : '';
  return `:${String(line)}:${String(column)}: ${String(partOf(first, 'message'))}${shown}`;
}

async function indexFile(
  config: ResolvedConfig,
  file: string,
  projectTags: string[],
  indexers: readonly Indexer[],
): Promise<FileResult> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  try {
    // (`search` ignores `lastIndex`, which a `g` flag would carry from file to file)
    const indexer = indexers.find((i) => file.search(i.test) !== -1);
    if (indexer === undefined && !SCRIPT.test(file))
      throw new Error(`No matching indexer found for ${file}`);
    if (indexer !== undefined && indexer !== csfIndexer) {
      const { entries, meta, modules } = await customCached(indexer, file, config, projectTags);
      const paths = new Set(entries.map((e) => e.importPath));
      return { entries, modules, metas: [...paths].map((p) => [p, meta]) };
    }
    const code = await Bun.file(file).text();
    const { entries, meta, notes } = entriesCached(code, file, rel, config.titleSpecs, projectTags);
    return {
      entries,
      modules: [file],
      metas: [[importPathOf(rel), meta]],
      notes: notes.map((text) => `${rel}: ${text}`),
    };
  } catch (error) {
    const syntax = syntaxError(error);
    return {
      entries: [],
      // One file that cannot be parsed fails the whole bundle: the catalog goes on without it
      modules: syntax === undefined && SCRIPT.test(file) ? [file] : [],
      metas: [],
      error: `${rel}${syntax ?? `: ${error instanceof Error ? error.message : String(error)}`}`,
    };
  }
}

/**
 * Storybook's project tags: the defaults plus `tags` of the preview, in its default export or as
 * an export of its own, read statically (Storybook also requires an inline array there).
 */
async function readProjectTags(preview: string | undefined): Promise<string[]> {
  if (preview === undefined) return DEFAULT_TAGS;
  const source = await Bun.file(preview).text();
  const meta = extractMetaSource(source);
  const own = meta === undefined ? exportedStrings(source, 'tags') : matchStringArray(meta, 'tags');
  return combineTags(...DEFAULT_TAGS, ...(own ?? []));
}

/** A docs page generated from a CSF file (not a Markdown or MDX page). */
function isAutodocs(e: IndexEntry): boolean {
  return e.type === 'docs' && e.exportName === '' && e.html === undefined && !isMdx(e.importPath);
}

/** `build --test` (Storybook's `build.test`) leaves docs pages out. */
function keptInTestBuild(e: IndexEntry, test: ResolvedConfig['testBuild']): boolean {
  if (test === undefined || e.type !== 'docs') return true;
  return isAutodocs(e) ? !test.disableAutoDocs : !test.disableMDXEntries;
}

/** Storybook's `docs.defaultName`: docs pages that got the default name take this one (and its id). */
function named(e: IndexEntry, name: string): IndexEntry {
  if (e.type !== 'docs' || e.name !== 'Docs' || name === 'Docs') return e;
  return { ...e, name, id: e.id.replace(/--docs$/u, `--${sanitize(name)}`) };
}

/**
 * `files`: what the catalog imports (the preview entry's importers). `notes`: the texts that were too
 * long, for `tellNotes`.
 */
export async function buildIndex(
  config: ResolvedConfig,
  knownFiles?: string[],
): Promise<{ index: StoryIndex; files: string[]; errors: string[]; notes: string[] }> {
  // As in Storybook, `stories` may match MDX pages too: they are indexed with the `docs` ones.
  const byGlob = knownFiles === undefined ? await storyFilesByGlob(config) : [knownFiles];
  const found = [...new Set(byGlob.flat())];
  const files = found.filter((f) => !isMdx(f));
  const [indexers, projectTags, docFiles] = await Promise.all([
    applyIndexers([svelteIndexer, csfIndexer], config.indexers),
    readProjectTags(config.preview),
    findStoryFiles({ root: config.root, stories: config.docs }),
  ]);
  const [results, pages] = await Promise.all([
    Promise.all(files.map((file) => indexFile(config, file, projectTags, indexers))),
    indexMarkdownDocs(config),
  ]);
  const mdxFiles = mdxPages(config, [...new Set([...found.filter(isMdx), ...docFiles])]);
  const errors = results.flatMap((r) => (r.error === undefined ? [] : [r.error]));
  const csfEntries = results.flatMap((r) => r.entries);
  const metas = new Map(results.flatMap((r) => r.metas));
  const fromCsf = { projectTags, metas };
  const mdxEntries = await Promise.all(
    mdxFiles.map((f) => indexMdx(f, config, csfEntries, fromCsf)),
  );
  const entries = new Map<string, IndexEntry>();
  const all = [...csfEntries, ...pages, ...mdxEntries]
    .map((e) => named(e, config.docsDefaultName))
    .filter((e) => keptInTestBuild(e, config.testBuild));
  all.forEach((e) => {
    const prev = entries.get(e.id);
    if (prev === undefined) {
      entries.set(e.id, e);
    } else if (isAutodocs(prev) && isAutodocs(e)) {
      // CSF files with the same title (and meta id) share one docs page, as in Storybook; it shows all their stories.
      // (A copy: entries are kept between re-indexes.)
      entries.set(e.id, { ...prev, description: prev.description ?? e.description });
    } else if (isAutodocs(prev) && isMdx(e.importPath)) {
      // An attached MDX page takes the place of the component's generated docs page.
      entries.set(e.id, e);
    } else {
      errors.push(`Duplicate id "${e.id}" in ${e.importPath} and ${prev.importPath}`);
    }
  });
  // A file that both `stories` and `docs` find keeps its place in `stories` (the first one counts)
  const fileOrder = [...new Set([...found, ...docFiles])].map((f) =>
    importPathOf(relative(config.root, f)),
  );
  const ordered = sortEntriesBy([...entries.values()], config.storySorts, fileOrder);
  const shown = shownEntries(ordered);
  return {
    index: { v: 5, entries: Object.fromEntries(shown.entries.map((e) => [e.id, e])) },
    files: [...new Set([...results.flatMap((r) => r.modules), ...mdxFiles])],
    errors,
    notes: [
      ...(knownFiles === undefined ? emptyGlobNotes(config, byGlob) : []),
      ...results.flatMap((r) => r.notes ?? []),
      ...shown.notes,
    ],
  };
}

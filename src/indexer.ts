/** Builds the story index (`index.json`) by statically scanning CSF files and Markdown pages. */
import { relative } from 'node:path';

import type { ResolvedConfig } from './config';
import {
  combineTags,
  DEFAULT_TAGS,
  isExportStory,
  sanitize,
  storyNameFromExport,
  testEntry,
  toId,
} from './csf';
import { topLevelProps } from './csfObject';
import {
  exportPosition,
  extractMetaSource,
  extractStorySource,
  findStoryName,
  findStoryTags,
  findStoryTests,
  jsDocBefore,
  matchString,
  matchStoryFilter,
  matchStringArray,
  metaPosition,
  storyHasPlay,
} from './csfSource';
import { findStoryFiles, indexMarkdownDocs, markdown } from './markdownDocs';
import { indexMdx, isMdx, mdxPages, type MetaFacts } from './mdx';
import { importPathOf, prefixedTitle, type TitleSpec, titleFor } from './storiesSpec';
import { sortEntries } from './storySort';
import type { IndexEntry, StoryIndex } from './types';

export { topLevelProps } from './csfObject';
export { extractStorySource } from './csfSource';

const LOADERS = { '.tsx': 'tsx', '.ts': 'ts', '.jsx': 'jsx' } as const;
const transpilers = new Map<string, Bun.Transpiler>();

function transpilerFor(file: string): Bun.Transpiler {
  const loader = Object.entries(LOADERS).find(([ext]) => file.endsWith(ext))?.[1] ?? 'js';
  const transpiler = transpilers.get(loader) ?? new Bun.Transpiler({ loader });
  transpilers.set(loader, transpiler);
  return transpiler;
}

export type CsfFileInfo = {
  title: string;
  metaId?: string | undefined;
  /** Markdown from the JSDoc above the meta. */
  description?: string | undefined;
  stories: {
    exportName: string;
    name: string;
    source?: string | undefined;
    description?: string | undefined;
    /** Story-level `tags`, merged with the meta's in the index. */
    tags: string[];
    /** Names of the story's `.test()` calls (CSF Factories). */
    tests: string[];
  }[];
  tags: string[];
};

/**
 * Statically analyse a CSF file without executing it. Uses Bun's native
 * transpiler for the export list and light-weight pattern matching for meta.
 */
export function analyzeCsf(
  code: string,
  file: string,
  relPath: string,
  titleSpecs: readonly TitleSpec[] = [],
): CsfFileInfo {
  const { exports } = transpilerFor(file).scan(code);
  const metaSrc = extractMetaSource(code) ?? '{}';
  const metaFilter = {
    includeStories: matchStoryFilter(metaSrc, 'includeStories'),
    excludeStories: matchStoryFilter(metaSrc, 'excludeStories'),
  };
  const tests = findStoryTests(code);
  const stories = exports
    .filter((key) => isExportStory(key, metaFilter))
    .toSorted((a, b) => exportPosition(code, a) - exportPosition(code, b))
    .map((exportName) => {
      const source = extractStorySource(code, exportName);
      return {
        exportName,
        name: findStoryName(code, exportName) ?? storyNameFromExport(exportName),
        source,
        description: jsDocBefore(code, exportPosition(code, exportName)),
        // Storybook adds `play-fn` to stories with a play function (the meta's counts for all).
        tags: [
          ...findStoryTags(code, exportName),
          ...(storyHasPlay(code, exportName) ? ['play-fn'] : []),
        ],
        tests: tests.get(exportName) ?? [],
      };
    });
  const title = matchString(metaSrc, 'title');
  return {
    title:
      title === undefined || title === ''
        ? titleFor(relPath, titleSpecs)
        : prefixedTitle(relPath, titleSpecs, title),
    metaId: matchString(metaSrc, 'id'),
    stories,
    tags: [
      ...matchStringArray(metaSrc, 'tags'),
      ...(topLevelProps(metaSrc).has('play') ? ['play-fn'] : []),
    ],
    description: jsDocBefore(code, metaPosition(code)),
  };
}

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
      description: markdown(s.description),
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
          description: markdown(info.description),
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
};
const analyzed = new Map<string, Analyzed>();

/** The stories' source of `file` when the index last read the same text (src/storySources.ts). */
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
): Pick<Analyzed, 'entries' | 'meta'> {
  const hit = analyzed.get(file);
  const key = `${rel}\0${JSON.stringify(titleSpecs)}\0${projectTags.join('\0')}`;
  if (hit?.code === code && hit.key === key) return hit;
  const info = analyzeCsf(code, file, rel, titleSpecs);
  const entries = entriesForFile(info, rel, projectTags);
  const sources = Object.fromEntries(
    info.stories.flatMap((st) => (st.source === undefined ? [] : [[st.exportName, st.source]])),
  );
  const meta = { tags: info.tags, description: markdown(info.description) };
  analyzed.set(file, { code, key, entries, meta, sources });
  return { entries, meta };
}

/** `meta`: importPath and the meta's own tags and JSDoc (for attached MDX pages). */
type FileResult = { entries: IndexEntry[]; meta?: readonly [string, MetaFacts]; error?: string };

async function indexFile(
  config: ResolvedConfig,
  file: string,
  projectTags: string[],
): Promise<FileResult> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  try {
    const code = await Bun.file(file).text();
    const { entries, meta } = entriesCached(code, file, rel, config.titleSpecs, projectTags);
    return { entries, meta: [importPathOf(rel), meta] };
  } catch (error) {
    return {
      entries: [],
      error: `${rel}: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Storybook's project tags: the defaults plus `tags` of the preview's default export, read
 * statically (Storybook also requires an inline array there).
 */
async function readProjectTags(preview: string | undefined): Promise<string[]> {
  if (preview === undefined) return DEFAULT_TAGS;
  const meta = extractMetaSource(await Bun.file(preview).text());
  return combineTags(
    ...DEFAULT_TAGS,
    ...(meta === undefined ? [] : matchStringArray(meta, 'tags')),
  );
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

export async function buildIndex(
  config: ResolvedConfig,
  knownFiles?: string[],
): Promise<{ index: StoryIndex; files: string[]; errors: string[] }> {
  // As in Storybook, `stories` may match MDX pages too: they are indexed with the `docs` ones.
  const found = knownFiles ?? (await findStoryFiles(config));
  const files = found.filter((f) => !isMdx(f));
  const [projectTags, docFiles] = await Promise.all([
    readProjectTags(config.preview),
    findStoryFiles({ root: config.root, stories: config.docs }),
  ]);
  const [results, pages] = await Promise.all([
    Promise.all(files.map((file) => indexFile(config, file, projectTags))),
    indexMarkdownDocs(config),
  ]);
  const mdxFiles = mdxPages(config, [...new Set([...found.filter(isMdx), ...docFiles])]);
  const errors = results.flatMap((r) => (r.error === undefined ? [] : [r.error]));
  const csfEntries = results.flatMap((r) => r.entries);
  const metas = new Map(results.flatMap((r) => (r.meta === undefined ? [] : [r.meta])));
  const fromCsf = { projectTags, metas };
  const mdxEntries = await Promise.all(
    mdxFiles.map((f) => indexMdx(f, config, csfEntries, fromCsf)),
  );
  const entries = new Map<string, IndexEntry>();
  const all = [...csfEntries, ...pages, ...mdxEntries]
    .map((e) => named(e, config.docsDefaultName))
    .filter((e) => keptInTestBuild(e, config.testBuild));
  for (const e of all) {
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
  }
  const fileOrder = [...found, ...docFiles].map((f) => importPathOf(relative(config.root, f)));
  const ordered = sortEntries([...entries.values()], config.storySort, fileOrder);
  return {
    index: { v: 5, entries: Object.fromEntries(ordered.map((e) => [e.id, e])) },
    files: [...files, ...mdxFiles],
    errors,
  };
}

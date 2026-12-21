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
  topLevelProps,
} from './csfSource';
import { indexMdx, isMdx } from './mdx';
import { type TitleSpec, titleFor } from './storiesSpec';
import { sortEntries } from './storySort';
import type { IndexEntry, StoryIndex } from './types';

export { extractStorySource, topLevelProps } from './csfSource';

const LOADERS = { '.tsx': 'tsx', '.ts': 'ts', '.jsx': 'jsx' } as const;
const transpilers = new Map<string, Bun.Transpiler>();

function transpilerFor(file: string): Bun.Transpiler {
  const loader = Object.entries(LOADERS).find(([ext]) => file.endsWith(ext))?.[1] ?? 'js';
  const transpiler = transpilers.get(loader) ?? new Bun.Transpiler({ loader });
  transpilers.set(loader, transpiler);
  return transpiler;
}

async function findStoryFiles(config: Pick<ResolvedConfig, 'root' | 'stories'>): Promise<string[]> {
  const perPattern = await Promise.all(
    config.stories.map((pattern) =>
      Array.fromAsync(
        new Bun.Glob(pattern).scan({ cwd: config.root, absolute: true, onlyFiles: true }),
      ),
    ),
  );
  return [...new Set(perPattern.flat().filter((f) => !f.includes('/node_modules/')))].toSorted();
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
    title: title === undefined || title === '' ? titleFor(relPath, titleSpecs) : title,
    metaId: matchString(metaSrc, 'id'),
    stories,
    tags: [
      ...matchStringArray(metaSrc, 'tags'),
      ...(topLevelProps(metaSrc).has('play') ? ['play-fn'] : []),
    ],
    description: jsDocBefore(code, metaPosition(code)),
  };
}

/** Render Markdown with Bun's built-in (native) parser. Raw `<script>` etc. are neutralised by the GFM tag filter. */
function markdown(src: string | undefined): string | undefined {
  if (src === undefined) return undefined;
  return Bun.markdown.html(src, { tagFilter: true, autolinks: true, headings: { ids: true } });
}

function entriesForFile(info: CsfFileInfo, rel: string, projectTags: string[]): IndexEntry[] {
  const kind = info.metaId ?? info.title;
  const importPath = `./${rel}`;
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
      source: s.source,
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

const FRONT_MATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---\r?\n?/u;
const FM_LINE = /^(?<key>\w+)\s*:\s*(?<value>.*)$/u;

function frontMatter(raw: string): { meta: Map<string, string>; body: string } {
  const fm = FRONT_MATTER.exec(raw);
  const meta = new Map<string, string>();
  for (const line of (fm?.groups?.['body'] ?? '').split('\n')) {
    const g = FM_LINE.exec(line.trim())?.groups;
    const key = g?.['key'];
    if (key !== undefined) meta.set(key, (g?.['value'] ?? '').replaceAll(/^['"]|['"]$/gu, ''));
  }
  return { meta, body: fm === null ? raw : raw.slice(fm[0].length) };
}

/** Standalone Markdown pages (`*.docs.md`, `docs/**\/*.md`) become docs entries in the sidebar. */
async function indexMarkdownDocs(
  config: Pick<ResolvedConfig, 'root' | 'docs' | 'titleSpecs'>,
): Promise<IndexEntry[]> {
  const found = await findStoryFiles({ root: config.root, stories: config.docs });
  const files = found.filter((f) => !isMdx(f));
  return Promise.all(
    files.map(async (file): Promise<IndexEntry> => {
      const rel = relative(config.root, file).replaceAll('\\', '/');
      const titlePath = rel.replace(/\.docs\.md$/u, '.md'); // Card.docs.md: Card.stories' title
      const { meta, body } = frontMatter(await Bun.file(file).text());
      const heading = /^#\s+(?<h>.+)$/mu.exec(body)?.groups?.['h']?.trim();
      const title = meta.get('title') ?? titleFor(rel, config.titleSpecs, titlePath);
      const name = meta.get('name') ?? heading ?? 'Docs';
      const tags = (meta.get('tags') ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t !== '');
      return {
        id: toId(title, name),
        title,
        name,
        exportName: '',
        importPath: `./${rel}`,
        type: 'docs',
        tags: combineTags(...DEFAULT_TAGS, ...tags),
        storiesImports: [],
        html: markdown(body),
      };
    }),
  );
}

// The dev server re-indexes on every save; only files whose text changed are analysed again.
type Specs = readonly TitleSpec[];
const analyzed = new Map<string, { code: string; key: string; info: CsfFileInfo }>();

function analyzeCached(code: string, file: string, rel: string, titleSpecs: Specs): CsfFileInfo {
  const hit = analyzed.get(file);
  const key = `${rel}\0${JSON.stringify(titleSpecs)}`;
  if (hit?.code === code && hit.key === key) return hit.info;
  const info = analyzeCsf(code, file, rel, titleSpecs);
  analyzed.set(file, { code, key, info });
  return info;
}

type FileResult = { entries: IndexEntry[]; error?: string };

async function indexFile(
  config: ResolvedConfig,
  file: string,
  projectTags: string[],
): Promise<FileResult> {
  const rel = relative(config.root, file).replaceAll('\\', '/');
  try {
    const code = await Bun.file(file).text();
    return {
      entries: entriesForFile(analyzeCached(code, file, rel, config.titleSpecs), rel, projectTags),
    };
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

export async function buildIndex(
  config: ResolvedConfig,
  knownFiles?: string[],
): Promise<{ index: StoryIndex; files: string[]; errors: string[] }> {
  const files = knownFiles?.filter((f) => !isMdx(f)) ?? (await findStoryFiles(config));
  const projectTags = await readProjectTags(config.preview);
  const [results, pages, mdxFiles] = await Promise.all([
    Promise.all(files.map((file) => indexFile(config, file, projectTags))),
    indexMarkdownDocs(config),
    findStoryFiles({ root: config.root, stories: config.docs }).then((fs) => fs.filter(isMdx)),
  ]);
  const errors = results.flatMap((r) => (r.error === undefined ? [] : [r.error]));
  const csfEntries = results.flatMap((r) => r.entries);
  const mdxPages = await Promise.all(mdxFiles.map((f) => indexMdx(f, config, csfEntries)));
  const entries = new Map<string, IndexEntry>();
  for (const e of [...csfEntries, ...pages, ...mdxPages]) {
    const prev = entries.get(e.id);
    if (prev === undefined) {
      entries.set(e.id, e);
    } else if (isAutodocs(prev) && isAutodocs(e)) {
      // CSF files with the same title (and meta id) share one docs page, as in Storybook; it shows all their stories.
      prev.description ??= e.description;
    } else if (isAutodocs(prev) && isMdx(e.importPath)) {
      // An attached MDX page takes the place of the component's generated docs page.
      entries.set(e.id, e);
    } else {
      errors.push(`Duplicate id "${e.id}" in ${e.importPath} and ${prev.importPath}`);
    }
  }
  const ordered = sortEntries([...entries.values()], config.storySort);
  return {
    index: { v: 5, entries: Object.fromEntries(ordered.map((e) => [e.id, e])) },
    files: [...files, ...mdxFiles],
    errors,
  };
}

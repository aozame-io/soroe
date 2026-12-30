/** Reads CSF files without running them: the indexer that is always there. */
import {
  inNamedOrder,
  isExportStory,
  sanitize,
  storyNameFromExport,
  toId,
} from '../../shared/csf/csf';
import { topLevelProps } from '../../shared/csf/csfObject';
import {
  classesAndEnums,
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
  namedExportsOrder,
  storyHasPlay,
} from '../../shared/csf/csfSource';
import type { Indexer, IndexInput } from '../../shared/options/define';
import { prefixedTitle, type TitleSpec, titleFor } from './storiesSpec';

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
  /** The title written in the file, without the `titlePrefix`. */
  ownTitle?: string | undefined;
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

/** The title written in a file (behind the `titlePrefix`), or its auto-title. */
export function titleOf(
  relPath: string,
  specs: readonly TitleSpec[],
  title: string | undefined,
): string {
  return title === undefined || title === ''
    ? titleFor(relPath, specs)
    : prefixedTitle(relPath, specs, title);
}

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
  const found = extractMetaSource(code);
  // As Storybook (NoMetaError). CSF Factories have no default export: their meta is found above
  if (found === undefined && !exports.includes('default'))
    throw new Error(
      'CSF: missing default export. A stories file needs `export default { … }` (the meta).',
    );
  const metaSrc = found ?? '{}';
  const metaFilter = {
    includeStories: matchStoryFilter(metaSrc, 'includeStories'),
    excludeStories: matchStoryFilter(metaSrc, 'excludeStories'),
  };
  const tests = findStoryTests(code);
  const others = classesAndEnums(code);
  const inFile = exports
    .filter((key) => !others.has(key) && isExportStory(key, metaFilter))
    .toSorted((a, b) => exportPosition(code, a) - exportPosition(code, b));
  const stories = inNamedOrder(inFile, namedExportsOrder(code)).map((exportName) => {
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
    title: titleOf(relPath, titleSpecs, title),
    ownTitle: title,
    metaId: matchString(metaSrc, 'id'),
    stories,
    tags: [
      ...matchStringArray(metaSrc, 'tags'),
      ...(topLevelProps(metaSrc).has('play') ? ['play-fn'] : []),
    ],
    description: jsDocBefore(code, metaPosition(code)),
  };
}

/** Storybook's CSF indexer reads files with these names. */
const CSF_FILE = /(?:stories|story)\.(?:m?js|ts)x?$/u;
/** A story and its `.test()`s. */
function storyInputs(
  s: CsfFileInfo['stories'][number],
  info: CsfFileInfo,
  title: string,
): IndexInput[] {
  const id = toId(info.metaId ?? title, storyNameFromExport(s.exportName));
  const tags = [...info.tags, ...s.tags];
  const entry = (own: Partial<IndexInput>): IndexInput => ({
    type: 'story',
    exportName: s.exportName,
    title,
    metaId: info.metaId,
    metaTags: info.tags,
    ...own,
  });
  return [
    entry({ name: s.name, tags, __id: id }),
    ...s.tests.map((name) =>
      entry({
        subtype: 'test',
        name,
        tags: [...tags, '!autodocs', 'test-fn'],
        __id: `${id}:${sanitize(name)}`,
        parent: id,
        parentName: s.name,
      }),
    ),
  ];
}

/**
 * The built-in indexer as hooks of `experimental_indexers` see it, to keep, wrap or call. When it
 * is the one that matches, `indexFile` reads the file directly (with descriptions and sources).
 */
export const csfIndexer: Indexer = {
  test: CSF_FILE,
  async createIndex(fileName, { makeTitle }) {
    const info = analyzeCsf(await Bun.file(fileName).text(), fileName, fileName);
    const title = makeTitle(info.ownTitle);
    return info.stories.flatMap((s) => storyInputs(s, info, title));
  },
};

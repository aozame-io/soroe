/** Story-file discovery and standalone Markdown docs pages (`*.docs.md`, `docs/**\/*.md`). */
import { basename, relative } from 'node:path';

import type { ResolvedConfig } from '../../server/config/resolvedConfig';
import { combineTags, DEFAULT_TAGS, toId } from '../../shared/csf/csf';
import type { IndexEntry } from '../../shared/types';
import { isMdx } from './mdx';
import { importPathOf, isDefaultGlob, prefixedTitle, titleFor } from './storiesSpec';

/** The files of each glob of `stories`, by path. */
export const storyFilesByGlob = (
  config: Pick<ResolvedConfig, 'root' | 'stories'>,
): Promise<string[][]> =>
  Promise.all(
    config.stories.map(async (pattern) => {
      const files = await Array.fromAsync(
        new Bun.Glob(pattern).scan({ cwd: config.root, absolute: true, onlyFiles: true }),
      );
      return files.filter((f) => !f.includes('/node_modules/')).toSorted();
    }),
  );

/** Like Storybook's file order: pattern by pattern, each pattern's files by path. */
export async function findStoryFiles(
  config: Pick<ResolvedConfig, 'root' | 'stories'>,
): Promise<string[]> {
  const perPattern = await storyFilesByGlob(config);
  return [...new Set(perPattern.flat())];
}

/** What to tell of globs that match no file: most likely a typo, or a folder that was moved. */
export function emptyGlobNotes(
  { stories, configFile }: Pick<ResolvedConfig, 'stories' | 'configFile'>,
  byGlob: readonly (readonly string[])[],
): string[] {
  const empty = stories.filter((_, i) => byGlob[i]?.length === 0);
  // Few projects have both default folders
  if (stories.every(isDefaultGlob))
    return empty.length < stories.length ? [] : [`no story files found (${stories.join(', ')})`];
  const from = configFile === undefined ? '' : `${basename(configFile)}: `;
  return empty.map((glob) => `${from}stories: no file matches "${glob}"`);
}

/** Render Markdown with Bun's built-in (native) parser. Raw `<script>` etc. are neutralised by the GFM tag filter. */
export function markdown(src: string | undefined): string | undefined {
  if (src === undefined) return undefined;
  return Bun.markdown.html(src, { tagFilter: true, autolinks: true, headings: { ids: true } });
}

const FRONT_MATTER = /^---\r?\n(?<body>[\s\S]*?)\r?\n---\r?\n?/u;
const FM_LINE = /^(?<key>\w+)\s*:\s*(?<value>.*)$/u;

function frontMatter(raw: string): { meta: Map<string, string>; body: string } {
  const fm = FRONT_MATTER.exec(raw);
  const meta = new Map<string, string>();
  (fm?.groups?.['body'] ?? '').split('\n').forEach((line) => {
    const g = FM_LINE.exec(line.trim())?.groups;
    const key = g?.['key'];
    if (key !== undefined) meta.set(key, (g?.['value'] ?? '').replaceAll(/^['"]|['"]$/gu, ''));
  });
  return { meta, body: fm === null ? raw : raw.slice(fm[0].length) };
}

/** Standalone Markdown pages (`*.docs.md`, `docs/**\/*.md`) become docs entries in the sidebar. */
export async function indexMarkdownDocs(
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
      const own = meta.get('title');
      const title =
        own === undefined
          ? titleFor(rel, config.titleSpecs, titlePath)
          : prefixedTitle(rel, config.titleSpecs, own);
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
        importPath: importPathOf(rel),
        type: 'docs',
        tags: combineTags(...DEFAULT_TAGS, ...tags),
        storiesImports: [],
        html: markdown(body),
      };
    }),
  );
}

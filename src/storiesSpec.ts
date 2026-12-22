/**
 * Storybook's `stories` entries (main.ts): a glob, or `{ directory, files, titlePrefix }`. The
 * auto-title of a file comes from the first entry whose glob matches it: the path after the entry's
 * `directory` (for a glob, the part before its first wildcard), behind `titlePrefix`.
 */
import { autoTitle } from './csf';
import type { StoriesEntry } from './define';
import { isRecord, stringOr } from './guards';

/** One `stories` (or `docs`) entry, ready to match files relative to the project root. */
export type TitleSpec = { directory: string; glob: string; titlePrefix: string };

const DEFAULT_FILES = '**/*.@(mdx|stories.@(js|jsx|mjs|ts|tsx))';

function clean(path: string): string {
  const out = path.replaceAll('\\', '/').replace(/^\.\//u, '').replace(/\/+$/u, '');
  return out === '.' ? '' : out;
}

/** `src/**\/*.stories.tsx` → `src`: the folders before the first wildcard. */
function globBase(glob: string): string {
  const parts = clean(glob).split('/');
  const wild = parts.findIndex((p) => /[*?[{!(]/u.test(p));
  return parts.slice(0, wild === -1 ? -1 : wild).join('/');
}

export function toTitleSpec(entry: StoriesEntry): TitleSpec {
  if (typeof entry === 'string') {
    return { directory: globBase(entry), glob: clean(entry), titlePrefix: '' };
  }
  const directory = clean(entry.directory);
  const files = entry.files ?? DEFAULT_FILES;
  return {
    directory,
    glob: directory === '' ? files : `${directory}/${files}`,
    titlePrefix: entry.titlePrefix ?? '',
  };
}

/**
 * The auto-title of `relPath` (relative to the root), from the first spec that matches it. `titlePath`
 * is titled instead when given (`Card.docs.md` takes the title of `Card.md`, like its stories).
 */
export function titleFor(
  relPath: string,
  specs: readonly TitleSpec[],
  titlePath = relPath,
): string {
  const rel = clean(relPath);
  const spec = specs.find((s) => new Bun.Glob(s.glob).match(rel));
  const path = clean(titlePath);
  return spec === undefined ? autoTitle(path) : autoTitle(path, spec.directory, spec.titlePrefix);
}

/**
 * Storybook's `importPath` for a file at `rel` (relative to the project): `./` in front, unless it
 * already starts with `./` or `../` (stories outside the project, `{ directory: '../lib' }`).
 */
export function importPathOf(rel: string): string {
  return /^\.{1,2}\//u.test(rel) ? rel : `./${rel}`;
}

/**
 * A title written in the file (`title: 'Accordion'`, `<Meta title=... />`), behind the `titlePrefix`
 * of the first spec that matches the file, as Storybook does.
 */
export function prefixedTitle(relPath: string, specs: readonly TitleSpec[], title: string): string {
  const rel = clean(relPath);
  const prefix = specs.find((s) => new Bun.Glob(s.glob).match(rel))?.titlePrefix ?? '';
  if (prefix === '') return title;
  return `${prefix}/${title}`
    .split('/')
    .filter((part) => part !== '')
    .join('/');
}

/** `stories` of the config file, without trusting its shape. */
export function toStoriesEntries(value: unknown): StoriesEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v: unknown): StoriesEntry[] => {
    if (typeof v === 'string') return [v];
    if (!isRecord(v) || typeof v['directory'] !== 'string') return [];
    return [
      {
        directory: v['directory'],
        files: stringOr(v['files']),
        titlePrefix: stringOr(v['titlePrefix']),
      },
    ];
  });
}

/** Story globs used when the config names none. */
export const DEFAULT_STORIES: readonly StoriesEntry[] = [
  'src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
  'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
];

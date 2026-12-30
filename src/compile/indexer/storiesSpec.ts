/**
 * Storybook's `stories` entries (main.ts): a glob, or `{ directory, files, titlePrefix }`. The
 * auto-title of a file comes from the first entry whose glob matches it: the path after the entry's
 * `directory` (for a glob, the part before its first wildcard), behind `titlePrefix`.
 */
import { autoTitle } from '../../shared/csf/csf';
import { read } from '../../shared/model/read';
import { Stories } from '../../shared/options/configModels';
import type { StoriesEntry } from '../../shared/options/define';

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
export const toStoriesEntries = (value: unknown): StoriesEntry[] | undefined =>
  read(Stories, value);

export type StoriesHook = (entries: StoriesEntry[]) => Promise<StoriesEntry[]>;

/** `stories(entries, options)` of a preset. A result that is not a list changes nothing. */
export function toStoriesHook(
  value: unknown,
  options: Record<string, unknown>,
): StoriesHook | undefined {
  if (typeof value !== 'function') return undefined;
  return async (entries) => {
    const out: unknown = await Reflect.apply(value, undefined, [entries, options]);
    return toStoriesEntries(out) ?? entries;
  };
}

/** Story globs used when the config names none. */
const DEFAULT_STORIES: readonly string[] = [
  'src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
  'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
];

export const isDefaultGlob = (glob: string): boolean => DEFAULT_STORIES.includes(glob);

/** The project's `stories` with what the addons' presets add to them, one preset after another. */
export async function storySpecsOf(
  own: readonly StoriesEntry[] | undefined,
  addons: readonly { stories?: StoriesHook | undefined }[],
): Promise<TitleSpec[]> {
  let entries = [...(own ?? DEFAULT_STORIES)];
  // One after another: each preset gets the list the one before it returned
  // oxlint-disable-next-line no-restricted-syntax -- one after another: each preset gets the list the one before it returned
  for (const { stories } of addons) if (stories !== undefined) entries = await stories(entries);
  return entries.map((entry) => toTitleSpec(entry));
}

/**
 * Files that `stories` finds but that are no module with stories: pages (Storybook's own setup
 * lists its MDX files there) and data, whose entries an addon's indexer makes (`*.flow.json`). The
 * test runners import story files themselves, so they leave these out.
 */
export const NO_MODULE_FILES = '**/*.{md,mdx,json,jsonc,json5,yaml,yml,toml}';

const noModule = new Bun.Glob(NO_MODULE_FILES);

export const isNoModule = (file: string): boolean => noModule.match(file);

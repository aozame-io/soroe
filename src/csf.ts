/** CSF helpers shared by the server (indexer) and the browser (preview). */

export function sanitize(input: string): string {
  return input
    .toLowerCase()
    .replaceAll(/[\s’–—―′¿'`~!@#$%^&*()_|+\-=?;:",.<>{}[\]\\/]/gu, '-')
    .replaceAll(/-+/gu, '-')
    .replace(/^-+/u, '')
    .replace(/-+$/u, '');
}

export function toId(kind: string, name: string): string {
  const k = sanitize(kind);
  const n = sanitize(name);
  if (k === '' || n === '') throw new Error(`Invalid story id for kind="${kind}" name="${name}"`);
  return `${k}--${n}`;
}

// The word rules of lodash's `startCase`, which Storybook uses for names (and therefore ids).
const WORDS =
  /\p{Lu}?\p{Ll}+(?=[^\p{L}]|\p{Lu}|$)|\p{Lu}+(?=[^\p{L}\d]|\p{Lu}\p{Ll}|$)|\p{Lu}?\p{Ll}+|\p{Lu}+|\d+/gu;

/**
 * Same as Storybook (`startCase`): `PrimaryButton` -> `Primary Button`, `Format12H` -> `Format 12 H`,
 * `snake_case` -> `Snake Case`.
 */
export function storyNameFromExport(key: string): string {
  const words = key.replaceAll(/['’]/gu, '').match(WORDS) ?? [];
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

type StoryFilter = string[] | RegExp | undefined;

function matches(filter: StoryFilter, key: string): boolean | undefined {
  if (filter === undefined) return undefined;
  return Array.isArray(filter) ? filter.includes(key) : filter.test(key);
}

export function isExportStory(
  key: string,
  meta: { includeStories?: StoryFilter; excludeStories?: StoryFilter } = {},
): boolean {
  if (key === 'default' || key.startsWith('__')) return false;
  if (matches(meta.includeStories, key) === false) return false;
  return matches(meta.excludeStories, key) !== true;
}

/**
 * Derive a sidebar title from a file path relative to the project root.
 * `src/components/Button/Button.stories.tsx` -> `Components/Button`
 */
export function autoTitle(relPath: string, stripPrefix = 'src/'): string {
  const normalized = relPath.replaceAll('\\', '/').replace(/^\.\//u, '');
  const withoutPrefix =
    stripPrefix !== '' && normalized.startsWith(stripPrefix)
      ? normalized.slice(stripPrefix.length)
      : normalized;
  const parts = withoutPrefix
    .replace(/\.(?:stories|story|docs)\.[a-z]+$|\.mdx?$/u, '')
    .replace(/\/index$/u, '')
    .split('/')
    .filter((part) => part !== '');
  // `Button/Button` -> `Button`
  const deduped = parts.length >= 2 && parts.at(-1) === parts.at(-2) ? parts.slice(0, -1) : parts;
  return deduped.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('/');
}

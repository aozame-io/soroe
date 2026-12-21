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

/** `PrimaryButton` -> `Primary Button`, `withIcon` -> `With Icon`. */
export function storyNameFromExport(key: string): string {
  return key
    .replaceAll('_', ' ')
    .replaceAll(/([a-z\d])([A-Z])/gu, '$1 $2')
    .replaceAll(/([A-Z]+)([A-Z][a-z\d]+)/gu, '$1 $2')
    .replaceAll(/\s+/gu, ' ')
    .trim()
    .replace(/^./u, (c) => c.toUpperCase());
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

/** CSF helpers shared by the server (indexer) and the browser (preview). */

export function sanitize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

export function toId(kind: string, name: string): string {
  const k = sanitize(kind);
  const n = sanitize(name);
  if (!k || !n) throw new Error(`Invalid story id for kind="${kind}" name="${name}"`);
  return `${k}--${n}`;
}

/** `PrimaryButton` -> `Primary Button`, `withIcon` -> `With Icon`. */
export function storyNameFromExport(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z\d]+)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (c) => c.toUpperCase());
}

export function isExportStory(
  key: string,
  meta: { includeStories?: string[] | RegExp; excludeStories?: string[] | RegExp } = {},
): boolean {
  if (key === 'default' || key.startsWith('__')) return false;
  const match = (m: string[] | RegExp | undefined) =>
    m === undefined ? undefined : Array.isArray(m) ? m.includes(key) : m.test(key);
  if (match(meta.includeStories) === false) return false;
  if (match(meta.excludeStories) === true) return false;
  return true;
}

/**
 * Derive a sidebar title from a file path relative to the project root.
 * `src/components/Button/Button.stories.tsx` -> `Components/Button`
 */
export function autoTitle(relPath: string, stripPrefix = 'src/'): string {
  let p = relPath.replace(/\\/g, '/');
  if (p.startsWith('./')) p = p.slice(2);
  if (stripPrefix && p.startsWith(stripPrefix)) p = p.slice(stripPrefix.length);
  p = p.replace(/\.(stories|story|docs)\.[a-z]+$|\.md$/u, '').replace(/\/index$/u, '');
  const parts = p.split('/').filter(Boolean);
  // `Button/Button` -> `Button`
  if (parts.length >= 2 && parts[parts.length - 1] === parts[parts.length - 2]) parts.pop();
  return parts.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('/');
}

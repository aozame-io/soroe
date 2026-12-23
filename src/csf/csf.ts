/** CSF helpers shared by the server (indexer) and the browser (preview). */
import type { IndexEntry } from '../types';

// `sanitize`, `toId` and `storyNameFromExport` are ports of Storybook's `storybook/internal/csf`
// (MIT, see THIRD_PARTY_NOTICES.md), kept behaviour-for-behaviour identical so story ids and
// `?path=/story/<id>` URLs match Storybook. Storybook's regexes have no `u` flag; ours do (lint), so
// letter classes are spelled `[A-Za-z]` instead of using `i`: with `u`, `i` would also match `ſ`/`K`.

/**
 * Results of the two helpers below for names seen before: the indexer asks for the same story names
 * (`Primary`, `Default`...) and titles over and over.
 */
const sanitizeCache = new Map<string, string>();
const startCaseCache = new Map<string, string>();

function remember(cache: Map<string, string>, key: string, value: string): string {
  if (cache.size >= 10_000) cache.clear();
  cache.set(key, value);
  return value;
}

export function sanitize(input: string): string {
  return sanitizeCache.get(input) ?? remember(sanitizeCache, input, sanitizeUncached(input));
}

function sanitizeUncached(input: string): string {
  return input
    .toLowerCase()
    .replaceAll(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:",.<>{}[\]\\/]/gu, '-')
    .replaceAll(/-+/gu, '-')
    .replace(/^-+/u, '')
    .replace(/-+$/u, '');
}

function sanitizeSafe(input: string, part: 'kind' | 'name'): string {
  const sanitized = sanitize(input);
  if (sanitized === '') {
    throw new Error(`Invalid ${part} '${input}', must include alphanumeric characters`);
  }
  return sanitized;
}

/** `toId('Example/Button', 'Primary')` -> `example-button--primary`. An empty name gives the kind id alone. */
export function toId(kind: string, name?: string): string {
  const k = sanitizeSafe(kind, 'kind');
  return name === undefined || name === '' ? k : `${k}--${sanitizeSafe(name, 'name')}`;
}

/**
 * Storybook's `toStartCaseStr`: `PrimaryButton` -> `Primary Button`, `Format12H` -> `Format 12 H`,
 * `snake_case` -> `Snake Case`. Non-ASCII letters are kept as they are (`通常` -> `通常`).
 */
export function storyNameFromExport(key: string): string {
  return startCaseCache.get(key) ?? remember(startCaseCache, key, startCase(key));
}

function startCase(key: string): string {
  return key
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replaceAll('.', ' ')
    .replaceAll(/([^\n])([A-Z])([a-z])/gu, '$1 $2$3')
    .replaceAll(/([a-z])([A-Z])/gu, '$1 $2')
    .replaceAll(/([A-Za-z])(\d)/gu, '$1 $2')
    .replaceAll(/(\d)([A-Za-z])/gu, '$1 $2')
    .replaceAll(/(\s|^)(\w)/gu, (_match, space: string, c: string) => `${space}${c.toUpperCase()}`)
    .replaceAll(/ +/gu, ' ')
    .trim();
}

/**
 * Story exports in the order of the file's `__namedExportsOrder` (Storybook's, written by tools that
 * reorder exports). Storybook refuses a list that leaves a story out; here those stories go last.
 */
export function inNamedOrder(keys: readonly string[], order: unknown): string[] {
  if (!Array.isArray(order) || order.length === 0) return [...keys];
  const at = (key: string): number => {
    const i = order.indexOf(key);
    return i === -1 ? order.length : i;
  };
  return keys.toSorted((a, b) => at(a) - at(b));
}

type StoryFilter = string[] | RegExp | undefined;

function matches(filter: StoryFilter, key: string): boolean | undefined {
  if (filter === undefined) return undefined;
  // `search`, not `test`: a `g` flag would make `test` start where the last match ended.
  return Array.isArray(filter) ? filter.includes(key) : key.search(filter) !== -1;
}

/** Exports that are never stories, whatever `includeStories` says. */
const NOT_STORIES = new Set(['default', '__esModule', '__namedExportsOrder']);

export function isExportStory(
  key: string,
  meta: { includeStories?: StoryFilter; excludeStories?: StoryFilter } = {},
): boolean {
  if (NOT_STORIES.has(key)) return false;
  if (matches(meta.includeStories, key) === false) return false;
  return matches(meta.excludeStories, key) !== true;
}

/**
 * Derive a sidebar title from a file path relative to the project root, as Storybook's auto-title
 * (`sanitize` in core/src/shared/story-index/autoTitle.ts): the file name keeps its case,
 * `button/Button.stories.tsx` -> `button/Button` collapses to `Button` (compared without case), and
 * `index.stories.tsx` / `stories.tsx` / `index.mdx` take the folder's name. `directory` (the
 * `stories` entry's folder) is left out and `titlePrefix` put in front, as in Storybook:
 * `('src/components/Button/Button.stories.tsx', 'src')` -> `components/Button`
 */
export function autoTitle(relPath: string, directory = '', titlePrefix = ''): string {
  const normalized = relPath.replaceAll('\\', '/').replace(/^\.\//u, '');
  const dir = directory.replaceAll('\\', '/').replace(/^\.\//u, '').replace(/\/+$/u, '');
  const suffix =
    dir !== '' && normalized.startsWith(`${dir}/`) ? normalized.slice(dir.length + 1) : normalized;
  const parts = `${titlePrefix}/${suffix}`.split('/').filter((part) => part !== '');
  return sanitizeTitleParts(parts).join('/');
}

function sanitizeTitleParts(parts: string[]): string[] {
  const last = parts.at(-1);
  if (last === undefined) return parts;
  const stripped = last.replace(/(?:\.(?:story|stories))?\.[^.]+$/iu, '');
  if (parts.length === 1) return [stripped];
  const nextToLast = parts.at(-2);
  if (stripped !== '' && stripped.toLowerCase() === nextToLast?.toLowerCase()) {
    return [...parts.slice(0, -2), stripped];
  }
  return stripped !== '' &&
    (/^(?:story|stories)\.[^.]+$/iu.test(last) || /^index$/iu.test(stripped))
    ? parts.slice(0, -1)
    : [...parts.slice(0, -1), stripped];
}

/** Tags every entry starts with, as in Storybook. `!name` removes a tag (`tags: ['!test']`). */
export const DEFAULT_TAGS = ['dev', 'test', 'manifest'];

/** Storybook's `combineTags`: later layers add tags, `!tag` removes one. */
export function combineTags(...tags: string[]): string[] {
  const out = new Set<string>();
  for (const tag of tags) {
    if (tag.startsWith('!')) out.delete(tag.slice(1));
    else if (tag.trim() !== '') out.add(tag);
  }
  return [...out];
}

/** A `<Story>.test()` entry under its story, as Storybook indexes it (`<story id>:<test>`, tag `test-fn`). */
export function testEntry(story: IndexEntry, name: string): IndexEntry {
  return {
    title: story.title,
    importPath: story.importPath,
    id: `${story.id}:${sanitize(name)}`,
    name,
    exportName: story.exportName,
    type: 'story',
    subtype: 'test',
    parent: story.id,
    parentName: story.name,
    tags: combineTags(...story.tags, '!autodocs', 'test-fn'),
  };
}

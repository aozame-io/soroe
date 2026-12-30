/**
 * Appends to a story file the line that registers its stories' original source in the browser
 * (client/preview/storySources.ts), instead of putting every story's source into `index.json`.
 */
import { relative } from 'node:path';

import { COMPONENT_NAMES } from '../../shared/csf/componentNames';
import { topLevelProps } from '../../shared/csf/csfObject';
import { extractMetaSource } from '../../shared/csf/csfSource';
import { STORY_SOURCES } from '../../story/run/hookNames';
import { analyzeCsf, cachedStorySources } from './indexer';
import { importPathOf } from './storiesSpec';
import { scopeRegistration } from './storyScope';

/** Export name → source of the story files' stories, from the index when it read the same text. */
function sourcesOf(file: string, original: string, rel: string): Record<string, string> {
  const cached = cachedStorySources(file, original);
  if (cached !== undefined) return cached;
  const stories = analyzeCsf(original, file, rel).stories.flatMap((s) =>
    s.source === undefined ? [] : [[s.exportName, s.source] as const],
  );
  return Object.fromEntries(stories);
}

/** An identifier, or a member of one (`Form.Field`): what a meta names its component with. */
const NAMED = /^[$A-Z_a-z][\w$]*(?:\.[$A-Z_a-z][\w$]*)*$/u;

/**
 * The line that tells the browser the name the meta of `original` gives its component
 * (csf/componentNames.ts). It runs at the end of the story file, where the name is in scope; the
 * minifier renames it there as everywhere else, and the text stays.
 */
export function componentRegistration(original: string): string | undefined {
  const meta = extractMetaSource(original);
  const name = meta === undefined ? undefined : topLevelProps(meta).get('component')?.trim();
  // `{ component }`: the variable is called `component`, which says nothing
  if (name === undefined || name === 'component' || !NAMED.test(name)) return undefined;
  const names = `(globalThis[Symbol.for(${JSON.stringify(COMPONENT_NAMES)})] ??= new WeakMap())`;
  return `;try { const c = ${name}; if (typeof c === "function" || (typeof c === "object" && c !== null)) ${names}.set(c, ${JSON.stringify(name)}); } catch {}\n`;
}

/** `code` (the module, maybe already changed by another plugin) with the registration of `original`'s sources. */
export function withStorySources(
  code: string,
  file: string,
  root: string,
  original: string,
): string {
  const rel = relative(root, file).replaceAll('\\', '/');
  const sources = sourcesOf(file, original, rel);
  const named = componentRegistration(original) ?? '';
  if (Object.keys(sources).length === 0) return named === '' ? code : `${code}\n${named}`;
  const key = JSON.stringify(importPathOf(rel));
  return `${code}\n;(globalThis[Symbol.for(${JSON.stringify(STORY_SOURCES)})] ??= new Map()).set(${key}, ${JSON.stringify(sources)});\n${named}${scopeRegistration(file, original, key)}`;
}

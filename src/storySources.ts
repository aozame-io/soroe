/**
 * Appends to a story file the line that registers its stories' original source in the browser
 * (client/preview/storySources.ts), instead of putting every story's source into `index.json`.
 */
import { relative } from 'node:path';

import { STORY_SOURCES } from './client/preview/storySources';
import { analyzeCsf, cachedStorySources } from './indexer';
import { importPathOf } from './storiesSpec';

/** Export name → source of the story files' stories, from the index when it read the same text. */
function sourcesOf(file: string, original: string, rel: string): Record<string, string> {
  const cached = cachedStorySources(file, original);
  if (cached !== undefined) return cached;
  const stories = analyzeCsf(original, file, rel).stories.flatMap((s) =>
    s.source === undefined ? [] : [[s.exportName, s.source] as const],
  );
  return Object.fromEntries(stories);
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
  if (Object.keys(sources).length === 0) return code;
  const key = JSON.stringify(importPathOf(rel));
  return `${code}\n;(globalThis[Symbol.for(${JSON.stringify(STORY_SOURCES)})] ??= new Map()).set(${key}, ${JSON.stringify(sources)});\n`;
}

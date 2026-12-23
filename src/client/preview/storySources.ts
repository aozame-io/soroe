/**
 * The original source text of each story, for the Code tab and the docs "Show code" panels.
 *
 * As in Storybook (its csf-plugin adds `parameters.docs.source.originalSource` while bundling), the
 * text travels with the story file's module, not in `index.json`: the bundler appends a line to each
 * story file that registers its stories' source here (src/indexer/storySources.ts), keyed by the file's
 * index path (`./src/Button.stories.tsx`) and export name.
 */
import type { IndexEntry } from '../../types';

/** `globalThis[Symbol.for(STORY_SOURCES)]`: index path → export name → source. */
export const STORY_SOURCES = 'soroe.storySources';

type Registry = Map<string, Record<string, string>>;

function registry(): Registry | undefined {
  const value: unknown = Reflect.get(globalThis, Symbol.for(STORY_SOURCES));
  return value instanceof Map ? (value as Registry) : undefined;
}

/** Source of the entry's story export, once its file's module has run (`entry.source` from older indexes). */
export function originalSource(
  entry: Pick<IndexEntry, 'importPath' | 'exportName' | 'source'> | undefined,
): string | undefined {
  if (entry === undefined) return undefined;
  return registry()?.get(entry.importPath)?.[entry.exportName] ?? entry.source;
}

/**
 * `experimental_searchFiles(existing, options)` of an addon's preset: gets what the search reads
 * (the parts of `soroe-search.json` and the story index), and returns more files for the addon's own
 * way to search (`experimental_setSearchSource` in the manager). Each is written to
 * `soroe-search/<name>`, and served by the dev server when it is asked for.
 */
import { isRecord } from '../../shared/guards';
import { log } from '../../shared/log';
import { SEARCH_DIR, type SearchPart } from '../../shared/search/parts';
import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';

type SearchFilesOptions = {
  parts: readonly SearchPart[];
  index: StoryIndex;
  /** The project's folder. */
  root: string;
};

export type SearchFilesHook = (
  existing: Record<string, unknown>,
  options: SearchFilesOptions,
) => Promise<Record<string, unknown>>;

/** The hook a preset exports, as part of its resolved addon. */
export function searchFilesHook(
  value: unknown,
  options: Record<string, unknown>,
): { searchFiles?: SearchFilesHook } {
  if (typeof value !== 'function') return {};
  const searchFiles: SearchFilesHook = async (existing, given) => {
    const out: unknown = await Reflect.apply(value, undefined, [
      existing,
      { ...options, ...given },
    ]);
    return isRecord(out) ? out : existing;
  };
  return { searchFiles };
}

/** A plain file name: never a path out of the folder. */
const NAME = /^\w[\w.-]*$/u;

const toBlob = (content: unknown): Blob | undefined => {
  if (content instanceof Blob) return content;
  if (typeof content === 'string') return new Blob([content]);
  return content instanceof Uint8Array ? new Blob([new Uint8Array(content)]) : undefined;
};

/** The files of the presets, by path. Without such an addon there are none, and nothing is done. */
export async function addonSearchFiles(
  config: Pick<ResolvedConfig, 'addons' | 'root'>,
  index: StoryIndex,
  parts: () => Promise<readonly SearchPart[]>,
): Promise<Map<string, Blob>> {
  const hooks = config.addons.flatMap(({ id, searchFiles }) =>
    searchFiles === undefined ? [] : [{ id, hook: searchFiles }],
  );
  if (hooks.length === 0) return new Map();
  const options: SearchFilesOptions = { parts: await parts(), index, root: config.root };
  let files: Record<string, unknown> = {};
  // oxlint-disable-next-line no-restricted-syntax -- each preset gets what the one before it returned
  for (const { id, hook } of hooks) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- as above
      files = await hook(files, options);
    } catch (error) {
      // The search by words works without them
      log.error(`addon "${id}": experimental_searchFiles failed: ${String(error)}`);
    }
  }
  return new Map(
    Object.entries(files).flatMap(([name, content]) => {
      const blob = toBlob(content);
      return NAME.test(name) && blob !== undefined ? [[`${SEARCH_DIR}/${name}`, blob]] : [];
    }),
  );
}

/** Which stories to test again after files changed, for the test widget's watch mode. */
import { resolve } from 'node:path';

import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { importGraph, storiesFor } from '../project/graph';

/**
 * The stories whose file is one of `files` or imports one, however far away; every story when
 * the config, or the preview or something it imports, changed. `!test` stories are left out.
 */
export async function affectedStories(
  config: ResolvedConfig,
  index: StoryIndex,
  files: string[],
): Promise<string[]> {
  const stories = Object.values(index.entries).filter(
    (e) => e.type === 'story' && e.tags.includes('test'),
  );
  const globals = [config.configFile, config.preview].filter((f) => f !== undefined);
  const fileOf = (importPath: string): string => resolve(config.root, importPath);
  const graph = await importGraph([...globals, ...stories.map((e) => fileOf(e.importPath))], {
    assets: true,
  });
  const hit = new Set(storiesFor(graph, files).map((h) => h.storyFile));
  const all = globals.some((f) => hit.has(f));
  return stories.filter((e) => all || hit.has(fileOf(e.importPath))).map((e) => e.id);
}

/** The ids with the tests attached to them (`<Story>.test()`), only of stories there are. */
export function withTests(index: StoryIndex, ids: string[]): string[] {
  const wanted = new Set(ids);
  return Object.values(index.entries)
    .filter(
      (e) =>
        e.type === 'story' &&
        (wanted.has(e.id) || (e.parent !== undefined && wanted.has(e.parent))),
    )
    .map((e) => e.id);
}

/**
 * What the page has to know of the stories for its first paint, before any script has run: the entry
 * that is shown first, and the stories that fill the canvas. Those paint a background of their own,
 * most often white; the others stand on the canvas's. Read from the text of the files.
 */
import { join } from 'node:path';

import { topLevelProps } from '../../shared/csf/csfObject';
import { extractMetaSource, storyObject } from '../../shared/csf/csfSource';
import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';

export type FirstEntries = {
  /** The `path` of what the bare address shows. */
  first?: string | undefined;
  /** Ids of the stories with `layout: 'fullscreen'`. */
  full: string[];
};

/** `parameters.layout` where it is written out as a string. */
function layoutOf(object: string | undefined): string | undefined {
  const parameters = topLevelProps(object ?? '{}').get('parameters');
  if (parameters?.startsWith('{') !== true) return undefined;
  const layout = topLevelProps(parameters).get('layout');
  return /^(?<q>['"`])(?<name>\w+)\k<q>/u.exec(layout ?? '')?.groups?.['name'];
}

export async function firstEntries(
  { root, preview }: ResolvedConfig,
  { entries }: StoryIndex,
): Promise<FirstEntries> {
  const all = Object.values(entries);
  const project =
    preview === undefined ? undefined : layoutOf(extractMetaSource(await Bun.file(preview).text()));
  const byFile = Map.groupBy(
    all.filter((entry) => entry.type === 'story'),
    (entry) => entry.importPath,
  );
  const full = await Promise.all(
    [...byFile].map(async ([path, stories]) => {
      const file = Bun.file(join(root, path));
      // An indexer of the project's may name a file that is not there
      const code = (await file.exists()) ? await file.text() : '';
      if (project !== 'fullscreen' && !code.includes('fullscreen')) return [];
      const shared = layoutOf(extractMetaSource(code)) ?? project;
      return stories
        .filter((s) => (layoutOf(storyObject(code, s.exportName)) ?? shared) === 'fullscreen')
        .map((s) => s.id);
    }),
  );
  const [first] = all;
  return {
    first: first === undefined ? undefined : `/${first.type}/${first.id}`,
    full: full.flat(),
  };
}

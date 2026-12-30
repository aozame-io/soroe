/**
 * The baseline of change detection (Storybook 11's): the index entries that existed when the dev
 * server started, or at the last commit. An entry that is not in it is new, also a story added to a
 * file that already had stories. Kept per commit in the cache folder, so a restart on the same
 * clean commit compares with the same entries.
 */
import { join } from 'node:path';

import { array, minLength, object, pipe } from '#vendor/valibot.js';

import { StoryId } from '../../shared/model/names';
import { readBody } from '../../shared/model/read';
import type { StoryIndex } from '../../shared/types';
import { git } from '../project/git';

const Baseline = object({ entryIds: pipe(array(StoryId), minLength(1)) });

/** The ids that count: stories and docs pages of real files. */
const entryIds = (index: StoryIndex): string[] =>
  Object.values(index.entries)
    .filter((e) => !e.importPath.startsWith('virtual:'))
    .map((e) => e.id)
    .toSorted((a, b) => a.localeCompare(b));

/** Whether the working tree is clean, and its commit; undefined outside a git repository. */
async function gitState(root: string): Promise<{ clean: boolean; head: string } | undefined> {
  const [status, head] = await Promise.all([
    git(root, ['status', '--porcelain']),
    git(root, ['rev-parse', 'HEAD']),
  ]);
  if (!status.ok || !head.ok) return undefined;
  return { clean: status.out.trim() === '', head: head.out.trim() };
}

export function changeBaseline(root: string, cacheDir: string) {
  let ids = new Set<string>();
  let ready: Promise<void> | undefined;
  const file = (head: string): string => join(cacheDir, 'change-baseline', `${head}.json`);

  const take = async (index: StoryIndex, head: string | undefined): Promise<void> => {
    const list = entryIds(index);
    ids = new Set(list);
    if (head !== undefined) await Bun.write(file(head), JSON.stringify({ entryIds: list }));
  };

  const init = async (index: StoryIndex): Promise<void> => {
    const state = await gitState(root);
    if (state === undefined) return;
    if (!state.clean) {
      await take(index, undefined);
      return;
    }
    const saved = Bun.file(file(state.head));
    // Also a file that cannot be read is written anew
    const baseline = await readBody(Baseline, saved);
    if (baseline === undefined) {
      await take(index, state.head);
    } else {
      ids = new Set(baseline.entryIds);
    }
  };

  /** Reads the baseline once; when that fails, there is none (no entry is new by it). */
  const start = (index: StoryIndex): Promise<void> =>
    (ready ??= (async () => {
      try {
        await init(index);
      } catch {
        ids = new Set();
      }
    })());

  return {
    /** The entries of `index` that are not in the baseline (none until there is one). */
    async newIds(index: StoryIndex): Promise<string[]> {
      await start(index);
      if (ids.size === 0) return [];
      return entryIds(index).filter((id) => !ids.has(id));
    },
    /** Git changed (a commit, a checkout): a clean tree becomes the new baseline. */
    async gitChanged(index: StoryIndex): Promise<void> {
      await start(index);
      const state = await gitState(root);
      if (state?.clean === true) await take(index, state.head);
    },
  };
}

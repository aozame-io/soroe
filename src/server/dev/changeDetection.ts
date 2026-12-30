/**
 * Change detection of the dev server (Storybook 11's): the stories that the uncommitted git
 * changes make new, modified or related, as statuses of type `storybook/change-detection` that the
 * manager shows in the sidebar. Rescanned after files change and after commits.
 */
import { watch, type FSWatcher } from 'node:fs';
import { resolve } from 'node:path';

import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { listChanged } from '../project/listChanged';
import { toolSources } from '../tools/sources';
import { changeBaseline } from './changeBaseline';

const CHANGES_ENDPOINT = '/__soroe/changes';

type ChangeValue = 'status-value:new' | 'status-value:modified' | 'status-value:affected';
/** Each changed story's value, by story id. */
export type Changes = Record<string, ChangeValue>;
export type ChangesMessage = { type: 'changes'; changes: Changes };

const DEBOUNCE_MS = 300;

/** The changed stories of the project as it is now (none outside a git repository). */
export async function scanChanges(config: ResolvedConfig, index: StoryIndex): Promise<Changes> {
  const project = await toolSources(() => Promise.resolve({ config, index })).project();
  const found = await listChanged(project, undefined);
  if (typeof found === 'string') return {};
  return Object.fromEntries(found.stories.map((s) => [s.storyId, `status-value:${s.status}`]));
}

async function gitDir(root: string): Promise<string | undefined> {
  const res = await Bun.$`git rev-parse --git-dir`.cwd(root).quiet().nothrow();
  return res.exitCode === 0 ? resolve(root, res.stdout.toString().trim()) : undefined;
}

export function changeDetection(
  load: () => Promise<{ config: ResolvedConfig; index: StoryIndex }>,
  broadcast: (msg: ChangesMessage) => void,
) {
  let changes: Changes = {};
  let json = '{}';
  let scanning: Promise<void> | undefined;
  let again = false;
  const isAgain = (): boolean => again;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let watcher: FSWatcher | undefined;
  let closed = false;
  let baseline: ReturnType<typeof changeBaseline> | undefined;
  /** `.git` changed since the last scan (a commit may have moved the baseline). */
  let gitMoved = false;

  /** The git changes, plus the entries that are new since the baseline (Storybook's rule). */
  const detect = async (config: ResolvedConfig, index: StoryIndex): Promise<Changes> => {
    baseline ??= changeBaseline(config.root, config.cacheDir);
    if (gitMoved) {
      gitMoved = false;
      await baseline.gitChanged(index);
    }
    const next = await scanChanges(config, index);
    const newIds = await baseline.newIds(index);
    newIds.forEach((id) => {
      next[id] = 'status-value:new';
    });
    return next;
  };

  const scan = async (): Promise<void> => {
    const { config, index } = await load();
    const next = await detect(config, index).catch((): Changes => ({}));
    const nextJson = JSON.stringify(next);
    if (nextJson === json || closed) return;
    changes = next;
    json = nextJson;
    broadcast({ type: 'changes', changes });
  };
  /** One scan at a time; a request during a scan runs one more after it. */
  const loop = async (): Promise<void> => {
    again = false;
    await scan();
    // a change came in while scanning: scan once more
    if (isAgain()) await loop();
  };
  const run = (): Promise<void> => {
    if (scanning !== undefined) {
      again = true;
      return scanning;
    }
    const current = (async () => {
      try {
        await loop();
      } finally {
        scanning = undefined;
      }
    })();
    scanning = current;
    return current;
  };
  let first: Promise<void> | undefined;

  return {
    /** Files changed: scan again a moment later. */
    schedule(): void {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        void run();
      }, DEBOUNCE_MS);
    },
    /** First scan; then commits, checkouts and staging rescan too (they move the baseline). */
    async start(root: string): Promise<void> {
      first ??= run();
      const dir = await gitDir(root);
      if (dir === undefined || closed) return;
      try {
        watcher = watch(dir, () => {
          gitMoved = true;
          this.schedule();
        });
      } catch {
        // no watching (the folder went away): files changes still rescan
      }
    },
    async respond(req: Request, pathname: string): Promise<Response | undefined> {
      if (pathname !== CHANGES_ENDPOINT || req.method !== 'GET') return undefined;
      await (first ??= run());
      return new Response(json, {
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      });
    },
    /** Scans now; resolves when the scan (and one asked for meanwhile) is done. */
    rescan: run,
    close(): void {
      closed = true;
      clearTimeout(timer);
      watcher?.close();
    },
  };
}

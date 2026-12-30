/**
 * The stories a git change affects, with how: new, modified, or affected through an import. Behind
 * `stories changed` (src/server/tools/stories.ts), the review of changes and the catalog's change marks.
 */
import { basename, resolve, sep } from 'node:path';

import type { StoryIndex } from '../../shared/types';
import { changedParts } from './changedParts';
import { changedFiles, changedPath, textsBefore, type ChangedFiles } from './git';
import { usageGraph, type UsageGraph } from './usage';

/** What this needs of the project the tools look at (src/server/tools/toolset.ts `Project`). */
type Project = {
  root: string;
  index: StoryIndex;
  usage: () => Promise<UsageGraph>;
  /** The config and preview files (absolute): a change to them can affect every story. */
  configFiles: string[];
};

export type StoryRef = { storyId: string; title: string; name: string; importPath: string };

/** Story entries by their file (absolute), in index order. */
export function storiesByFile(project: Project): Map<string, StoryRef[]> {
  const out = new Map<string, StoryRef[]>();
  Object.values(project.index.entries).forEach((e) => {
    if (e.type !== 'story') return;
    const file = resolve(project.root, e.importPath);
    const list = out.get(file) ?? [];
    list.push({ storyId: e.id, title: e.title, name: e.name, importPath: e.importPath });
    out.set(file, list);
  });
  return out;
}

type Status = 'new' | 'modified' | 'affected';
const RANK: Record<Status, number> = { new: 0, modified: 1, affected: 2 };
/** Rendering source files; tests, types and tool configs are not. */
const RENDERING = /\.(?:tsx?|jsx?|vue|svelte)$/u;
const NOT_RENDERING =
  /\.(?:test|spec|d)\.[cm]?[jt]sx?$|^(?:vite|vitest|soroe|eslint|prettier|tailwind|postcss)\.config\./u;

/** How the stories of the index use the files of the project. `whole`: files every story runs. */
export function storyUsage(
  root: string,
  index: StoryIndex,
  whole: readonly string[] = [],
): Promise<UsageGraph> {
  const entries = Object.values(index.entries).filter((e) => e.type === 'story');
  return usageGraph(
    entries.map((e) => ({ id: e.id, file: resolve(root, e.importPath), exportName: e.exportName })),
    whole,
  );
}

/**
 * The parts that changed of each file that a story loads, by its name in `files`. A change to
 * nothing a story shows (a comment, a type) leaves none.
 */
export async function partsOfChange(
  files: ChangedFiles,
  usage: UsageGraph,
): Promise<Map<string, string[]>> {
  const loaded = [...new Set([...files.changed, ...files.new])].filter((f) =>
    usage.files.has(changedPath(files, f)),
  );
  const before = await textsBefore(files, loaded);
  const parts = await Promise.all(
    loaded.map(async (file): Promise<[string, string[]]> => {
      const path = changedPath(files, file);
      return [file, await changedParts(path, before.get(file), await Bun.file(path).text())];
    }),
  );
  return new Map(parts);
}

/**
 * Each story's status for a change. Where the change is closest it is "modified": the stories of
 * the changed component itself when there are any, otherwise all that use it directly.
 */
async function changedStories(
  project: Project,
  files: ChangedFiles,
): Promise<{ statuses: Map<string, Status>; unreachable: string[]; config: string[] }> {
  const usage = await project.usage();
  const parts = await partsOfChange(files, usage);
  const statuses = new Map<string, Status>();
  const unreachable: string[] = [];
  const config: string[] = [];
  const inProject = (abs: string): boolean => abs.startsWith(project.root + sep);
  new Set([...files.changed, ...files.new]).forEach((file) => {
    const absolute = changedPath(files, file);
    if (project.configFiles.includes(absolute)) config.push(file);
    if (!usage.files.has(absolute)) {
      const name = basename(file);
      const folders = file.split('/');
      const skipped =
        folders.some((s) => s.startsWith('.') || s === 'node_modules' || s === '__tests__') ||
        folders[0] === 'scripts' ||
        config.includes(file);
      if (RENDERING.test(name) && !NOT_RENDERING.test(name) && !skipped) unreachable.push(file);
      return;
    }
    const uses = usage.users(parts.get(file) ?? []);
    const closest = Math.min(...uses.map((u) => u.depth));
    const near = uses.filter((u) => u.depth === closest);
    const own = near.filter((u) => u.own);
    const modified = new Set((closest === 0 || own.length === 0 ? near : own).map((u) => u.id));
    uses.forEach(({ id, depth }) => {
      const status: Status =
        files.new.has(file) && depth === 0 ? 'new' : modified.has(id) ? 'modified' : 'affected';
      const before = statuses.get(id);
      if (before === undefined || RANK[status] < RANK[before]) statuses.set(id, status);
    });
  });
  // the project's own files first: they are the likeliest to be components
  unreachable.sort(
    (a, b) => Number(!inProject(changedPath(files, a))) - Number(!inProject(changedPath(files, b))),
  );
  return { statuses, unreachable, config };
}

type ChangedStory = StoryRef & { status: Status };

/** The stories a git change affects (`since`: also what was committed since that ref), or why not. */
export async function listChanged(
  project: Project,
  since: string | undefined,
): Promise<{ stories: ChangedStory[]; unreachable: string[]; config: string[] } | string> {
  const files = await changedFiles(project.root, since);
  if (typeof files === 'string') return files;
  // Nothing to read the project for: the dev server asks after every save
  if (files.changed.size + files.new.size === 0)
    return { stories: [], unreachable: [], config: [] };
  const { statuses, unreachable, config } = await changedStories(project, files);
  const stories = Object.values(project.index.entries).flatMap((e): ChangedStory[] => {
    const status = statuses.get(e.id);
    if (status === undefined) return [];
    return [{ storyId: e.id, title: e.title, name: e.name, importPath: e.importPath, status }];
  });
  stories.sort((a, b) => RANK[a.status] - RANK[b.status] || a.storyId.localeCompare(b.storyId));
  return { stories, unreachable, config };
}

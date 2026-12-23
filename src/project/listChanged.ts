/**
 * The stories a git change affects, with how: new, modified, or affected through an import. Behind
 * `stories changed` (src/tools/stories.ts), the review of changes and the catalog's change marks.
 */
import { basename, resolve, sep } from 'node:path';

import type { StoryIndex } from '../types';
import { changedFiles, changedPath, type ChangedFiles } from './git';
import { storiesFor, type StoryGraph } from './graph';

/** What this needs of the project the tools look at (src/tools/toolset.ts `Project`). */
type Project = {
  root: string;
  index: StoryIndex;
  graph: () => Promise<StoryGraph>;
  /** The config and preview files (absolute): a change to them can affect every story. */
  configFiles: string[];
};

export type StoryRef = { storyId: string; title: string; name: string; importPath: string };

/** Story entries by their file (absolute), in index order. */
export function storiesByFile(project: Project): Map<string, StoryRef[]> {
  const out = new Map<string, StoryRef[]>();
  for (const e of Object.values(project.index.entries)) {
    if (e.type !== 'story') continue;
    const file = resolve(project.root, e.importPath);
    const list = out.get(file) ?? [];
    list.push({ storyId: e.id, title: e.title, name: e.name, importPath: e.importPath });
    out.set(file, list);
  }
  return out;
}

type Status = 'new' | 'modified' | 'affected';
const RANK: Record<Status, number> = { new: 0, modified: 1, affected: 2 };
/** Rendering source files; tests, types and tool configs are not. */
const RENDERING = /\.(?:tsx?|jsx?|vue|svelte)$/u;
const NOT_RENDERING =
  /\.(?:test|spec|d)\.[cm]?[jt]sx?$|^(?:vite|vitest|soroe|eslint|prettier|tailwind|postcss)\.config\./u;

/** Each story file's status for a change: new or modified where the change is closest. */
async function changedStories(
  project: Project,
  files: ChangedFiles,
): Promise<{ statuses: Map<string, Status>; unreachable: string[]; config: string[] }> {
  const graph = await project.graph();
  const statuses = new Map<string, Status>();
  const unreachable: string[] = [];
  const config: string[] = [];
  const inProject = (abs: string): boolean => abs.startsWith(project.root + sep);
  for (const file of new Set([...files.changed, ...files.new])) {
    const absolute = changedPath(files, file);
    const hits = storiesFor(graph, [absolute]);
    if (project.configFiles.includes(absolute)) config.push(file);
    if (hits.length === 0) {
      const name = basename(file);
      const parts = file.split('/');
      const skipped =
        parts.some((s) => s.startsWith('.') || s === 'node_modules' || s === '__tests__') ||
        parts[0] === 'scripts' ||
        config.includes(file);
      if (RENDERING.test(name) && !NOT_RENDERING.test(name) && !skipped) unreachable.push(file);
      continue;
    }
    const closest = Math.min(...hits.map((h) => h.depth));
    for (const { storyFile, depth } of hits) {
      const status: Status =
        files.new.has(file) && depth === 0 ? 'new' : depth === closest ? 'modified' : 'affected';
      const before = statuses.get(storyFile);
      if (before === undefined || RANK[status] < RANK[before]) statuses.set(storyFile, status);
    }
  }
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
  const { statuses, unreachable, config } = await changedStories(project, files);
  const byFile = storiesByFile(project);
  const stories = [...statuses].flatMap(([file, status]) =>
    (byFile.get(file) ?? []).map((s): ChangedStory => ({
      storyId: s.storyId,
      title: s.title,
      name: s.name,
      importPath: s.importPath,
      status,
    })),
  );
  stories.sort((a, b) => RANK[a.status] - RANK[b.status] || a.storyId.localeCompare(b.storyId));
  return { stories, unreachable, config };
}

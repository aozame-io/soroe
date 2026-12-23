/**
 * The `stories` toolset: `stories find-by-component` (the stories that render a file) and
 * `stories changed` (the stories a git change affects). Same arguments and output as Storybook
 * 11's, from soroe's own import graph (./graph.ts) instead of Vite's.
 */
import { basename, normalize, resolve, sep } from 'node:path';

import { changedFiles, type ChangedFiles } from '../project/git';
import { storiesFor, withBarrel } from '../project/graph';
import { previewTool } from './preview';
import type { Project, Toolset } from './toolset';

const DEFAULT_MAX_DISTANCE = 3;
/** At most this many unreachable changed files are named. */
const MAX_UNREACHABLE = 20;

type Match = { storyId: string; title: string; name: string; importPath: string; distance: number };
type Clipped = { count: number; distances: number[] };
type ComponentResult = {
  componentPath: string;
  matches: Match[];
  clipped?: Clipped | undefined;
  pathNotFound?: boolean | undefined;
};

const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);
const quoted = (files: string[]): string => files.map((f) => `\`${f}\``).join(', ');

/** Story entries by their file (absolute), in index order. */
function storiesByFile(project: Project): Map<string, Omit<Match, 'distance'>[]> {
  const out = new Map<string, Omit<Match, 'distance'>[]>();
  for (const e of Object.values(project.index.entries)) {
    if (e.type !== 'story') continue;
    const file = resolve(project.root, e.importPath);
    const list = out.get(file) ?? [];
    list.push({ storyId: e.id, title: e.title, name: e.name, importPath: e.importPath });
    out.set(file, list);
  }
  return out;
}

async function lookUp(
  project: Project,
  path: string,
  maxDistance: number,
): Promise<ComponentResult> {
  const componentPath = normalize(path);
  const absolute = resolve(project.root, path);
  if (!(await Bun.file(absolute).exists()))
    return { componentPath, matches: [], pathNotFound: true };
  const graph = await project.graph();
  const byFile = storiesByFile(project);
  const all = storiesFor(graph, await withBarrel(absolute)).flatMap(({ storyFile, depth }) =>
    (byFile.get(storyFile) ?? []).map((s): Match => ({
      storyId: s.storyId,
      title: s.title,
      name: s.name,
      importPath: s.importPath,
      distance: depth,
    })),
  );
  all.sort((a, b) => a.distance - b.distance || a.storyId.localeCompare(b.storyId));
  const matches = all.filter((m) => m.distance <= maxDistance);
  const hidden = all.filter((m) => m.distance > maxDistance);
  const clipped =
    hidden.length === 0
      ? undefined
      : { count: hidden.length, distances: [...new Set(hidden.map((m) => m.distance))] };
  return { componentPath, matches, clipped };
}

function clippedTail(c: Clipped, maxDistance: number): string {
  const first = c.distances[0] ?? 0;
  const last = c.distances.at(-1) ?? first;
  const range =
    c.distances.length === 1
      ? `distance ${String(first)}`
      : `distances ${String(first)}..${String(last)}`;
  return `+${String(c.count)} more ${plural(c.count, 'story', 'stories')} at ${range} hidden by \`maxDistance: ${String(maxDistance)}\``;
}

const storyLine = (m: Omit<Match, 'distance'>): string =>
  `- \`${m.storyId}\`: ${m.title} / ${m.name} (\`${m.importPath}\`)`;

function section(r: ComponentResult, maxDistance: number): string {
  if (r.pathNotFound === true)
    return `${r.componentPath}: path does not exist on disk — re-check the path you sent.`;
  if (r.matches.length === 0)
    return r.clipped === undefined
      ? `${r.componentPath}: no stories found`
      : `${r.componentPath}: no stories within \`maxDistance: ${String(maxDistance)}\` — ${clippedTail(r.clipped, maxDistance)}.`;
  const byDistance = new Map<number, Match[]>();
  for (const m of r.matches) byDistance.set(m.distance, [...(byDistance.get(m.distance) ?? []), m]);
  const distances = [...byDistance.keys()];
  const components = new Set(r.matches.map((m) => m.title)).size;
  const summary = distances
    .map((d) => `d${String(d)}=${String(byDistance.get(d)?.length ?? 0)}`)
    .join(', ');
  const lines = [
    `${r.componentPath}:`,
    `→ ${String(r.matches.length)} ${plural(r.matches.length, 'story', 'stories')} across ${String(components)} ${plural(components, 'component')}, distances ${String(distances[0] ?? 0)}..${String(distances.at(-1) ?? 0)} (${summary})`,
  ];
  for (const d of distances) {
    lines.push(
      `distance ${String(d)}:`,
      ...(byDistance.get(d) ?? []).map((m) => `  ${storyLine(m)}`),
    );
  }
  if (r.clipped !== undefined) lines.push(`  (${clippedTail(r.clipped, maxDistance)}.)`);
  return lines.join('\n');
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
    const absolute = resolve(files.root, file);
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
    (a, b) =>
      Number(!inProject(resolve(files.root, a))) - Number(!inProject(resolve(files.root, b))),
  );
  return { statuses, unreachable, config };
}

type ChangedStory = Omit<Match, 'distance'> & { status: Status };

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

export const storiesToolset: Toolset = {
  id: 'stories',
  description: 'Find the stories that render a file, or that a change affects.',
  tools: [
    previewTool,
    {
      name: 'changed',
      title: 'Get changed stories metadata',
      description: (ref) =>
        `List the stories that are new, modified or affected by the git changes: by default the uncommitted ones; with since, also what this branch committed since it forked from that ref. The list covers all changes so far, not only your last edit: check that every file you touched is covered, and pass the components that use a file it misses to ${ref('stories', 'find-by-component')}.`,
      args: {
        since: {
          type: 'string',
          description:
            'A git ref (branch, tag or commit): also list the stories for what this branch committed since it forked from it. Leave it out for the uncommitted changes only.',
        },
      },
      run: async ({ since }, ctx) => {
        const project = await ctx.project();
        const ref = typeof since === 'string' ? since : undefined;
        const changed = await listChanged(project, ref);
        if (typeof changed === 'string')
          return { ok: false, markdown: changed, data: { since: ref } };
        const { stories, unreachable, config } = changed;
        const count = (s: Status): number => stories.filter((x) => x.status === s).length;
        const counts = {
          new: count('new'),
          modified: count('modified'),
          affected: count('affected'),
        };
        const sinceText = ref === undefined ? '' : ` since \`${ref}\``;
        const shownUnreachable = unreachable.slice(0, MAX_UNREACHABLE);
        const configNote =
          config.length === 0
            ? ''
            : `\n\nChanged config files, which can affect every story: ${quoted(config)}.`;
        const note =
          configNote +
          (shownUnreachable.length === 0
            ? ''
            : `\n\nCoverage sanity check${unreachable.length > MAX_UNREACHABLE ? ` (first ${String(MAX_UNREACHABLE)} files)` : ''}: the working tree also contains modified file(s) that aren't reachable from any story (no static import path connects them), so this result can miss stories they affect: ${quoted(shownUnreachable)}. A component: write its stories, or tell the user. A file used without an import, such as a CSS-variable token: pass the components that use it to \`${ctx.ref('stories', 'find-by-component')}\`. Never invent story IDs to fill the gap.`);
        const data = {
          since: ref,
          stories,
          counts,
          unreachableFiles: shownUnreachable,
          changedConfigFiles: config,
        };
        if (stories.length === 0)
          return {
            ok: true,
            markdown: `No new, modified, or related stories detected${sinceText}.${note}`,
            data,
          };
        const parts = [
          `Detected ${String(stories.length)} changed ${plural(stories.length, 'story', 'stories')}${sinceText} (${String(counts.new)} new, ${String(counts.modified)} modified, ${String(counts.affected)} related).`,
        ];
        for (const [status, heading] of [
          ['new', 'New stories'],
          ['modified', 'Modified stories'],
          ['affected', 'Related stories'],
        ] as const) {
          const list = stories.filter((s) => s.status === status);
          if (list.length > 0) parts.push(`${heading}:\n${list.map(storyLine).join('\n')}`);
        }
        const gap =
          shownUnreachable.length > 0 ? ' and any you found for the files listed above' : '';
        const next = `\n\nNext: when the user (or the agent instructions of the project) asked for a review, or the user asked to see the stories of the change, call **${ctx.ref('review', 'create')}** curating these story IDs${gap}. A review shows the stories as they are when it is created, so an edit after it needs a new review; individual preview URLs do not replace it. A change with no visible effect, such as to a callback, tests or types, gets no review: say that nothing visible changed. This list covers your edits so far.`;
        return { ok: true, markdown: `${parts.join('\n\n')}${note}${next}`, data };
      },
    },
    {
      name: 'find-by-component',
      title: 'Get stories for component files',
      description: () =>
        "Map component source files to the stories that render them, with story ids from the catalog's index: never derive ids from file names or titles. Resolve what you need (files you edited, a feature the user named, the users of a shared file) to component file paths first. Results are sorted by distance: 0 = the path is a story file, 1 = a story file imports it, 2 and more = through other files. A component with no stories has none yet: say so.",
      args: {
        componentPaths: {
          type: 'array',
          required: true,
          description:
            'Paths of component source files (absolute, or relative to the project). Story files are accepted too: they match themselves at distance 0.',
        },
        maxDistance: {
          type: 'integer',
          description:
            'The largest import distance to include (default 3). Raise it for more stories, lower it for fewer.',
        },
      },
      run: async ({ componentPaths, maxDistance }, ctx) => {
        const project = await ctx.project();
        const max =
          typeof maxDistance === 'number' && maxDistance > 0 ? maxDistance : DEFAULT_MAX_DISTANCE;
        const paths = Array.isArray(componentPaths) ? [...new Set(componentPaths.map(String))] : [];
        const results = await Promise.all(paths.map((p) => lookUp(project, p, max)));
        const markdown =
          results.length === 0
            ? 'No component paths provided.'
            : results.map((r) => section(r, max)).join('\n\n');
        return { ok: true, markdown, data: { results, maxDistance: max } };
      },
    },
  ],
};

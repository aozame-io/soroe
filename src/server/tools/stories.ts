/**
 * The `stories` toolset: `stories find-by-component` (the stories that render a file) and
 * `stories changed` (the stories a git change affects). Same arguments and output as Storybook
 * 11's, from soroe's own import graph (./graph.ts) instead of Vite's.
 */
import { normalize, resolve } from 'node:path';

import { array } from '#vendor/valibot.js';

import { Path, Word } from '../../shared/model/names';
import { nearest } from '../../shared/model/text';
import { storiesFor, withBarrel } from '../project/graph';
import { listChanged, storiesByFile, type StoryRef } from '../project/listChanged';
import { previewTool } from './preview';
import { defineTool, type Project, type Toolset } from './toolset';

const DEFAULT_MAX_DISTANCE = 3;
/** At most this many unreachable changed files are named. */
const MAX_UNREACHABLE = 20;

type Match = StoryRef & { distance: number };
type Clipped = { count: number; distances: number[] };
type ComponentResult = {
  componentPath: string;
  matches: Match[];
  clipped?: Clipped | undefined;
  pathNotFound?: boolean | undefined;
};

const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);
const quoted = (files: string[]): string => files.map((f) => `\`${f}\``).join(', ');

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

const storyLine = (m: StoryRef): string =>
  `- \`${m.storyId}\`: ${m.title} / ${m.name} (\`${m.importPath}\`)`;

function section(r: ComponentResult, maxDistance: number): string {
  if (r.pathNotFound === true)
    return `${r.componentPath}: path does not exist on disk — re-check the path you sent.`;
  if (r.matches.length === 0)
    return r.clipped === undefined
      ? `${r.componentPath}: no stories found`
      : `${r.componentPath}: no stories within \`maxDistance: ${String(maxDistance)}\` — ${clippedTail(r.clipped, maxDistance)}.`;
  const byDistance = new Map<number, Match[]>();
  r.matches.forEach((m) => {
    byDistance.set(m.distance, [...(byDistance.get(m.distance) ?? []), m]);
  });
  const distances = [...byDistance.keys()];
  const components = new Set(r.matches.map((m) => m.title)).size;
  const summary = distances
    .map((d) => `d${String(d)}=${String(byDistance.get(d)?.length ?? 0)}`)
    .join(', ');
  const lines = [
    `${r.componentPath}:`,
    `→ ${String(r.matches.length)} ${plural(r.matches.length, 'story', 'stories')} across ${String(components)} ${plural(components, 'component')}, distances ${String(distances[0] ?? 0)}..${String(distances.at(-1) ?? 0)} (${summary})`,
  ];
  distances.forEach((d) => {
    lines.push(
      `distance ${String(d)}:`,
      ...(byDistance.get(d) ?? []).map((m) => `  ${storyLine(m)}`),
    );
  });
  if (r.clipped !== undefined) lines.push(`  (${clippedTail(r.clipped, maxDistance)}.)`);
  return lines.join('\n');
}

export const storiesToolset: Toolset = {
  id: 'stories',
  description: 'Find the stories that render a file, or that a change affects.',
  tools: [
    previewTool,
    defineTool({
      name: 'changed',
      title: 'Get changed stories metadata',
      description: (ref) =>
        `List the stories that are new, modified or affected by the git changes: by default the uncommitted ones; with since, also what this branch committed since it forked from that ref. The list covers all changes so far, not only your last edit: check that every file you touched is covered, and pass the components that use a file it misses to ${ref('stories', 'find-by-component')}.`,
      args: {
        since: {
          type: 'string',
          model: Word,
          description:
            'A git ref (branch, tag or commit): also list the stories for what this branch committed since it forked from it. Leave it out for the uncommitted changes only.',
        },
      },
      run: async ({ since: ref }, ctx) => {
        const project = await ctx.project();
        const changed = await listChanged(project, ref);
        if (typeof changed === 'string')
          return { ok: false, markdown: changed, data: { since: ref } };
        const { stories, unreachable, config } = changed;
        const count = (s: (typeof stories)[number]['status']): number =>
          stories.filter((x) => x.status === s).length;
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
        (
          [
            ['new', 'New stories'],
            ['modified', 'Modified stories'],
            ['affected', 'Related stories'],
          ] as const
        ).forEach(([status, heading]) => {
          const list = stories.filter((s) => s.status === status);
          if (list.length > 0) parts.push(`${heading}:\n${list.map(storyLine).join('\n')}`);
        });
        const gap =
          shownUnreachable.length > 0 ? ' and any you found for the files listed above' : '';
        const next = `\n\nNext: when the user (or the agent instructions of the project) asked for a review, or the user asked to see the stories of the change, call **${ctx.ref('review', 'create')}** curating these story IDs${gap}. A review shows the stories as they are when it is created, so an edit after it needs a new review; individual preview URLs do not replace it. A change with no visible effect, such as to a callback, tests or types, gets no review: say that nothing visible changed. This list covers your edits so far.`;
        return { ok: true, markdown: `${parts.join('\n\n')}${note}${next}`, data };
      },
    }),
    defineTool({
      name: 'find-by-component',
      title: 'Get stories for component files',
      description: () =>
        "Map component source files to the stories that render them, with story ids from the catalog's index: never derive ids from file names or titles. Resolve what you need (files you edited, a feature the user named, the users of a shared file) to component file paths first. Results are sorted by distance: 0 = the path is a story file, 1 = a story file imports it, 2 and more = through other files. A component with no stories has none yet: say so.",
      args: {
        componentPaths: {
          type: 'array',
          required: true,
          model: array(Path),
          description:
            'Paths of component source files (absolute, or relative to the project). Story files are accepted too: they match themselves at distance 0.',
        },
        maxDistance: {
          type: 'integer',
          model: nearest('MaxDistance', { min: 1, max: 1000, or: DEFAULT_MAX_DISTANCE }),
          description:
            'The largest import distance to include (default 3). Raise it for more stories, lower it for fewer.',
        },
      },
      run: async ({ componentPaths, maxDistance: max = DEFAULT_MAX_DISTANCE }, ctx) => {
        const project = await ctx.project();
        const paths = [...new Set(componentPaths)];
        const results = await Promise.all(paths.map((p) => lookUp(project, p, max)));
        const markdown =
          results.length === 0
            ? 'No component paths provided.'
            : results.map((r) => section(r, max)).join('\n\n');
        return { ok: true, markdown, data: { results, maxDistance: max } };
      },
    }),
  ],
};

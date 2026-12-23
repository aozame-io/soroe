/**
 * `soroe build --review <ref>`: the stories that a branch changed, written into the catalog as
 * `review.json`. A published catalog has no server and no git, so the list is made at build time;
 * the manager shows it on the review page (`?path=/review/`).
 */
import { resolve, sep } from 'node:path';

import type { ResolvedConfig } from '../config/config';
import { changedFiles, changedPath, git } from '../project/git';
import { importGraph } from '../project/graph';
import { listChanged } from '../project/listChanged';
import type { Project } from '../tools/toolset';
import type { StoryIndex } from '../types';

export type ChangedReview = {
  /** The ref the branch is compared with, as given. */
  since: string;
  /** The commit that was built: "seen" marks belong to it. */
  head: string;
  /** Story ids. */
  new: string[];
  modified: string[];
  /** Stories of components that use a changed one. */
  affected: string[];
  /** Changed files that every story uses: the preview, what it imports, and the config. */
  shared: string[];
  /** Changed components and style sheets of the project that no story imports. */
  unreachable: string[];
};

const STYLE_SHEET = /\.(?:css|scss|sass|less|styl|pcss)$/u;

/** What a build looks at for every list: the stories, and what they and the preview import. */
async function reviewProject(config: ResolvedConfig, index: StoryIndex) {
  const entries = Object.values(index.entries).filter((e) => e.type === 'story');
  const globals = [config.configFile, config.preview].filter((f) => f !== undefined);
  // Style sheets count too: they are most of what a design review looks at
  const [graph, common] = await Promise.all([
    importGraph(
      entries.map((e) => resolve(config.root, e.importPath)),
      { assets: true },
    ),
    importGraph(config.preview === undefined ? [] : [config.preview], { assets: true }),
  ]);
  const project: Project = {
    root: config.root,
    configDir: config.configDir,
    index,
    graph: () => Promise.resolve(graph),
    unreadable: [],
    configFiles: globals,
    a11y: false,
    port: config.port,
  };
  return { project, graph, common, globals };
}

async function changedSince(
  config: ResolvedConfig,
  { project, graph, common, globals }: Awaited<ReturnType<typeof reviewProject>>,
  since: string,
): Promise<ChangedReview> {
  const files = await changedFiles(config.root, since);
  if (typeof files === 'string') throw new Error(`--review: ${files}`);
  const [found, head] = await Promise.all([
    listChanged(project, since),
    git(config.root, ['rev-parse', 'HEAD']),
  ]);
  if (typeof found === 'string') throw new Error(`--review: ${found}`);
  const absolute = (file: string): string => changedPath(files, file);
  const isShared = (file: string): boolean =>
    common.has(absolute(file)) || globals.includes(absolute(file));
  const changed = [...files.changed, ...files.new].toSorted((a, b) => a.localeCompare(b));
  const styles = changed.filter((f) => STYLE_SHEET.test(f) && !graph.has(absolute(f)));
  const ids = (status: 'new' | 'modified' | 'affected'): string[] =>
    found.stories.filter((s) => s.status === status).map((s) => s.storyId);
  return {
    since,
    head: head.out.trim(),
    new: ids('new'),
    modified: ids('modified'),
    affected: ids('affected'),
    shared: changed.filter((f) => isShared(f)),
    // In a monorepo, the changes to other packages say nothing about this catalog
    unreachable: [...new Set([...found.unreachable, ...styles])].filter(
      (f) => !isShared(f) && absolute(f).startsWith(config.root + sep),
    ),
  };
}

/**
 * One list for each point, in their order. The imports are read once for all of them. Throws when
 * git cannot say what changed, or a review would look empty by mistake.
 */
export async function changedReviews(
  config: ResolvedConfig,
  index: StoryIndex,
  points: readonly { since: string }[],
): Promise<ChangedReview[]> {
  const project = await reviewProject(config, index);
  return Promise.all(points.map(({ since }) => changedSince(config, project, since)));
}

/** The list of the first catalog of `compare`, and of a build that compares with none. */
const REVIEW_FILE = 'review.json';

export type ReviewPoint = {
  /** The file the list is written to. */
  file: string;
  /** The catalog of `compare` it belongs to. Without one, it is the list every catalog shows. */
  id?: string;
  /** The git ref the stories are compared with. */
  since: string;
};

/**
 * `given` are the refs of `--review`, which go with the catalogs in their order. A catalog without
 * one uses the `ref` of its config, and gets no list of its own when it has none either. Nothing is
 * written unless `--review` was given: the lists need the git history, which not every build has.
 */
export function reviewPoints(
  compare: readonly { id: string; ref?: string }[],
  given: readonly string[],
): ReviewPoint[] {
  const [first, ...more] = given;
  if (first === undefined) return [];
  if (given.length > Math.max(compare.length, 1))
    throw new Error(
      `--review: ${String(given.length)} refs, but ${String(compare.length)} catalogs to compare with (\`compare\` or --compare). Each ref goes with one catalog, in their order.`,
    );
  const others = compare.slice(1).flatMap(({ id, ref }, i): ReviewPoint[] => {
    const since = more[i] ?? ref;
    return since === undefined ? [] : [{ file: `review-${id}.json`, id, since }];
  });
  return [{ file: REVIEW_FILE, since: first }, ...others];
}

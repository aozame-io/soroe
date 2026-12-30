/**
 * `soroe test --changed [ref]`: which stories a git change can make fail or look different. When
 * that cannot be told from the imports (a lockfile, a font in `public/`), it is every story: a story
 * tested for nothing costs a moment, one left out hides a bug.
 */
import { basename, dirname, isAbsolute, normalize, resolve, sep } from 'node:path';

import { UsageError } from '../../compile/bundler/buildError';
import { log } from '../../shared/log';
import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { changedFiles, changedPath } from './git';
import { importGraph, storiesFor } from './graph';

type ChangedStories = {
  /** Story ids. */
  ids: Set<string>;
  /** The changed file that makes it every story. */
  because?: string | undefined;
};

/** What the packages and the compiler are, in the project's folder or one above it (a monorepo). */
const PROJECT_FILE =
  /^(?:package\.json|bun\.lockb?|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|pnpm-workspace\.yaml|bunfig\.toml|\.npmrc|tsconfig.*\.json)$/u;
/** Files that change a story only when a story imports them. */
const SOURCE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx?)$/u;
/** `tailwind.config.ts`, `postcss.config.js`, `src/lib/__mocks__/session.ts`: used without an import. */
const IMPLICIT = /\.config\.[^./]+$|\/__mocks__\//u;

const isIn = (file: string, dir: string): boolean => file.startsWith(dir + sep);

/** The files every story depends on, besides the packages. */
function sharedFiles(config: ResolvedConfig): string[] {
  const { configFile, preview, addons, plugins, rendererPath, mocks } = config;
  return [
    configFile,
    preview,
    rendererPath,
    ...addons.flatMap((a) => a.previewAnnotations),
    ...plugins,
    ...mocks.map((m) => m.replacement),
  ].filter(
    (f): f is string => f !== undefined && isAbsolute(f) && !f.includes(`${sep}node_modules${sep}`),
  );
}

/** The stories that `files` (absolute) concern, among those of `index`. */
async function storiesOfChange(
  config: ResolvedConfig,
  index: StoryIndex,
  files: string[],
): Promise<ChangedStories> {
  const stories = Object.values(index.entries).filter((e) => e.type === 'story');
  const fileOf = (importPath: string): string => resolve(config.root, importPath);
  const shared = sharedFiles(config);
  const [graph, common] = await Promise.all([
    importGraph(
      stories.map((e) => fileOf(e.importPath)),
      { assets: true },
    ),
    importGraph(shared, { assets: true }),
  ]);
  const own = [config.visualDir, config.visualReportDir, config.outDir, config.cacheDir];
  const forAll = (file: string): boolean => {
    if (own.some((dir) => isIn(file, dir))) return false;
    if (common.has(normalize(file))) return true;
    if (PROJECT_FILE.test(basename(file)) && isIn(config.root + sep, dirname(file))) return true;
    if (config.staticDirs.some(({ from }) => isIn(file, from))) return true;
    if (!isIn(file, config.root) || graph.has(normalize(file))) return false;
    return IMPLICIT.test(file) || !SOURCE.test(file);
  };
  const because = files.find((f) => forAll(f));
  const hit = new Set(storiesFor(graph, files).map((h) => h.storyFile));
  const ids = stories
    .filter((e) => because !== undefined || hit.has(fileOf(e.importPath)))
    .map((e) => e.id);
  return { ids: new Set(ids), because };
}

/**
 * The stories changed by what is not committed yet and, with `since`, by what the branch committed
 * since it forked from that ref. Throws when git cannot say.
 */
export async function changedStories(
  config: ResolvedConfig,
  index: StoryIndex,
  since: string | undefined,
): Promise<ChangedStories> {
  const files = await changedFiles(config.root, since);
  if (typeof files === 'string')
    // `--changed Button` reads "Button" as the ref: a story filter goes in front of the option
    throw new UsageError(
      `--changed: ${files}${files.includes('is not a git ref') ? ' To filter stories as well, write the filter first: soroe test <filter> --changed.' : ''}`,
    );
  const all = [...files.changed, ...files.new, ...files.deleted];
  const { ids, because } = await storiesOfChange(
    config,
    index,
    all.map((f) => changedPath(files, f)),
  );
  return { ids, because: all.find((f) => changedPath(files, f) === because) };
}

/** The stories `--changed` leaves of those chosen already (all of them, unless `chosen` says). */
export async function onlyChanged(
  changed: true | string | undefined,
  chosen: ReadonlySet<string> | undefined,
  index: StoryIndex,
  config: () => Promise<ResolvedConfig>,
): Promise<ReadonlySet<string> | undefined> {
  if (changed === undefined) return chosen;
  const since = changed === true ? undefined : changed;
  const { ids, because } = await changedStories(await config(), index, since);
  if (because !== undefined) log.info(`every story: ${because} changed`);
  return chosen === undefined ? ids : new Set([...ids].filter((id) => chosen.has(id)));
}

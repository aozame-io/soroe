import { mkdir, rm } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { BuildError } from '../../compile/bundler/buildError';
import { pruneCompileCache } from '../../compile/bundler/compileCache';
import { buildIndex } from '../../compile/indexer/indexer';
import { withVite } from '../../compile/vite';
import { log } from '../../shared/log';
import { publishedIndex } from '../../shared/options/catalogFormat';
import type { ShareConfig } from '../../shared/options/share';
import { SEARCH_FILE } from '../../shared/search/parts';
import type { StoryIndex } from '../../shared/types';
import { writeManagerEntry } from '../config/addonEntries';
import { loadConfig, type ConfigOverrides } from '../config/config';
import { tellNotes } from '../config/configFile';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { copyStaticDirs } from '../config/staticDirs';
import type { CoverageFilter } from '../coverage/report';
import { collectManifest } from '../manifest/build';
import { buildManifests } from '../manifest/files';
import { collectSearch } from '../manifest/searchBuild';
import { addonSearchFiles } from '../manifest/searchHook';
import type { VisualSettings } from '../visual/visualSettings';
import { buildManager, bundlePreview, writePreviewHtml } from './builder';
import { isMcpHost, MCP_HOSTS, mcpFunction, writeMcpEntry } from './edge';
import { firstEntries } from './firstEntries';
import { managerHtml } from './managerHtml';
import { assertRemovable } from './removable';
import { VERSION } from './version';

export type BuildResult = {
  outDir: string;
  /** The project folder, and `test --coverage`'s file filter. */
  root: string;
  coverage: CoverageFilter;
  /** `visual` of the config, whose modes the tests run in. */
  visual: VisualSettings;
  index: StoryIndex;
  /** The name of the catalog, and `share` of the config when the build has a page for each link. */
  title: string;
  share: ShareConfig | undefined;
  /** Paths in the output (with `check`: the ones a build would write). */
  files: string[];
  ms: number;
};

export type BuildOptions = ConfigOverrides & {
  cwd?: string | undefined;
  quiet?: boolean | undefined;
  /** `--stats-json [dir]`: writes Bun's metafile of the preview as `preview-stats.json` (`true`: into the output). */
  statsJson?: string | boolean | undefined;
  /** Build for `test --coverage` (see `bundlePreview`). */
  coverage?: boolean | undefined;
  /** Write a source map beside each script of the preview, for the lines of a test's errors. */
  sourceMaps?: boolean | undefined;
  /** Bundle the development code of React and others, which warns of mistakes (default: `production`). */
  mode?: 'development' | 'production' | undefined;
  /** `--check`: the same build, but nothing is written and the output folder stays as it is. */
  check?: boolean | undefined;
  /**
   * `--review <ref>`: marks the stories changed since the branch forked from this git
   * ref. Several refs go with the catalogs of `compare`, in their order (src/server/review/changed.ts).
   */
  review?: string | string[] | undefined;
  /** `--mcp <host>`: adds the function that answers `/mcp` on that host (src/server/build/edge.ts). */
  mcp?: string | undefined;
};

/** The entry of `--mcp <host>`'s function; refuses what the function could not serve. */
function mcpEntryFor(config: ResolvedConfig, host: string): Promise<string> {
  if (!isMcpHost(host)) throw new Error(`--mcp must be one of: ${MCP_HOSTS.join(', ')}`);
  if (config.features.componentsManifest === false)
    throw new Error('--mcp needs the manifests: remove `features.componentsManifest: false`');
  return writeMcpEntry(config);
}

/**
 * The build empties its output folder first, so one that holds what the build reads is refused:
 * `-o src` deleted the stories, and then reported success. (`assertRemovable` refuses the project.)
 */
function refuseSourceFolder({ outDir, root, staticDirs }: ResolvedConfig, files: string[]): void {
  const sources = [...staticDirs.map((dir) => dir.from), ...files];
  const held = sources.find((path) => path === outDir || path.startsWith(outDir + sep));
  if (held === undefined) return;
  throw new BuildError([
    `the output folder ${outDir} holds ${relative(root, held)}, and a build deletes its output folder first: choose another folder (-o)`,
  ]);
}

/** The export addon's entry, as `shared.ts` of the addon names it (tests/addons/export/exportCatalog.test.ts). */
const EXPORT_ADDON = '@soroe/soroe/addons/export';

/** Replaces the output folder. */
async function writeOutput(
  { outDir, staticDirs, root }: ResolvedConfig,
  output: [path: string, data: Blob | string][],
): Promise<void> {
  assertRemovable(outDir, [root, process.cwd()], '`outDir` or `-o`');
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await copyStaticDirs(staticDirs, outDir);
  await Promise.all(
    output.map(async ([path, data]) => {
      const full = join(outDir, path);
      await mkdir(dirname(full), { recursive: true });
      await Bun.write(full, data);
    }),
  );
}

/** Build a fully static catalog (deployable to any static host). */
export async function buildStatic(opts: BuildOptions = {}): Promise<BuildResult> {
  const {
    cwd,
    quiet,
    statsJson,
    coverage,
    sourceMaps,
    mode = 'production',
    check,
    review,
    mcp,
    ...overrides
  } = opts;
  if (check === true && statsJson === true)
    throw new Error('--check writes no output: give --stats-json a folder');
  const t0 = performance.now();
  const config = await withVite(await loadConfig(cwd, overrides), 'production');
  tellNotes(config);
  // before any work: the answer does not depend on the build
  if (check !== true)
    assertRemovable(config.outDir, [config.root, process.cwd()], '`outDir` or `-o`');
  const { index, files, errors, notes } = await buildIndex(config);
  tellNotes({ notes });
  if (errors.length > 0) throw new BuildError(errors);
  if (check !== true) refuseSourceFolder(config, files);

  // Bun caches directory listings for the whole process, and both bundles look into the cache dir.
  // Every generated file has to exist before either bundle starts: otherwise the one that starts
  // first can cache the folder without the other's entry ("Could not resolve ./../preview.ts").
  const page = await writePreviewHtml(config, files);
  if (!config.previewOnly) await writeManagerEntry(config, review !== undefined);
  const mcpEntry = mcp === undefined ? undefined : await mcpEntryFor(config, mcp);
  // Storybook 11's manifests for AI agents (`features.componentsManifest`, on unless `false`) and
  // those of addons, read from the sources while Bun bundles
  const collected =
    config.features.componentsManifest === false ? undefined : collectManifest(config, index);
  const manifests = buildManifests(config, index, collected);
  // What the sidebar's search finds in docs pages and descriptions (nobody searches a test build)
  const search =
    config.previewOnly || config.testBuild !== undefined
      ? undefined
      : (async () => collectSearch(config, index, await collected))();
  const searchFiles =
    search === undefined
      ? undefined
      : addonSearchFiles(config, index, async () => {
          const { parts } = await search;
          return parts;
        });
  // Few builds make the lists, and reading every module of the project takes a parser
  const lists =
    config.previewOnly || review === undefined ? undefined : await import('../review/changed');
  const points = lists?.reviewPoints(config.compare, [review ?? []].flat()) ?? [];
  const changed = points.length === 0 ? undefined : lists?.changedReviews(config, index, points);
  const [preview, manager, astro, reviewed, mcpFiles] = await Promise.all([
    bundlePreview(config, page, mode, { coverage, sourceMaps }),
    config.previewOnly ? undefined : buildManager(config, review !== undefined),
    // Astro stories need a bundler plugin of the project's: without one there is nothing to load
    config.plugins.length === 0
      ? []
      : import('../../compile/frameworks/astro/server').then((m) =>
          m.prerenderAstro(config, files),
        ),
    changed,
    mcpEntry === undefined ? [] : mcpFunction(mcpEntry),
  ]);

  const { share } = config;
  const shared = share === undefined || manager === undefined ? undefined : await import('./share');

  // the compile cache keeps what this build used (edits would otherwise pile up in it)
  await pruneCompileCache(config.root);

  const output: [path: string, data: Blob | string][] = [
    ...(manager === undefined
      ? []
      : [
          [
            'index.html',
            managerHtml(config, false, manager, {
              entries: await firstEntries(config, index),
              review: reviewed !== undefined,
              reviews: Object.fromEntries(
                points.flatMap((p) => (p.id === undefined ? [] : [[p.id, p.file]])),
              ),
              ...(share && shared ? { tags: shared.catalogTags(share, config.title) } : {}),
            }),
          ] as [string, string],
        ]),
    ['iframe.html', preview.html],
    ['index.json', publishedIndex(index, VERSION)],
    ...(manager?.files ?? []),
    ...preview.files,
    ...astro,
    ...(await manifests),
    ...(reviewed ?? []).map(
      (list, i) => [points[i]?.file ?? '', JSON.stringify(list)] as [string, string],
    ),
    ...(search === undefined
      ? []
      : [[SEARCH_FILE, JSON.stringify(await search)] as [string, string]]),
    ...((await searchFiles) ?? []),
    ...mcpFiles,
    ...(share && shared ? shared.sharePages(share, config.title, index) : []),
  ];
  if (check !== true) await writeOutput(config, output);
  // Read only by a build with the export addon: the others do not load the module
  if (check !== true && config.addons.some((addon) => addon.id === EXPORT_ADDON)) {
    const { writeFileList } = await import('./fileList');
    await writeFileList(config.outDir);
  }

  if (statsJson !== undefined && statsJson !== false) {
    const file = join(
      statsJson === true ? config.outDir : resolve(statsJson),
      'preview-stats.json',
    );
    await mkdir(dirname(file), { recursive: true });
    await Bun.write(file, JSON.stringify(preview.metafile, null, 2));
    log.info(`preview stats written to ${relative(process.cwd(), file)}`);
  }

  const ms = Math.round(performance.now() - t0);
  if (quiet !== true) {
    const stories = Object.values(index.entries).filter((e) => e.type === 'story').length;
    const total = output.reduce((sum, [, data]) => sum + new Blob([data]).size, 0);
    const detail = log.dim(`(${(total / 1024).toFixed(0)} KB, ${ms} ms)`);
    const out = relative(process.cwd(), config.outDir);
    const count = log.bold(String(stories));
    log.info(
      check === true
        ? `checked ${count} stories: the catalog builds, nothing written ${detail}`
        : `built ${count} stories → ${log.bold(out === '' ? '.' : out)} ${detail}`,
    );
    if (check === true)
      log.info(log.dim('the tests make this check too (soroe test): a CI job needs only one'));
  }
  return {
    outDir: config.outDir,
    root: config.root,
    coverage: config.coverage,
    visual: config.visual,
    index,
    title: config.title,
    share: shared === undefined ? undefined : share,
    files: output.map(([path]) => path).toSorted(),
    ms,
  };
}

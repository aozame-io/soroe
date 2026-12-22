import { mkdir, rm } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';

import { writeManagerEntry } from './addonEntries';
import { buildManager, bundlePreview, writePreviewHtml } from './builder';
import { BuildError } from './buildError';
import { pruneCompileCache } from './compileCache';
import { loadConfig, type ConfigOverrides } from './config';
import type { CoverageFilter } from './coverage/report';
import { prerenderAstro } from './frameworks/astro/server';
import { buildIndex } from './indexer';
import { log } from './log';
import { managerHtml } from './managerHtml';
import { buildManifests } from './manifest/files';
import { copyStaticDirs } from './staticDirs';
import type { StoryIndex } from './types';

export type BuildResult = {
  outDir: string;
  /** The project folder, and `test --coverage`'s file filter. */
  root: string;
  coverage: CoverageFilter;
  index: StoryIndex;
  files: string[];
  ms: number;
};

/** Build a fully static catalog (deployable to any static host). */
export type BuildOptions = ConfigOverrides & {
  cwd?: string | undefined;
  quiet?: boolean | undefined;
  /** `--stats-json [dir]`: writes Bun's metafile of the preview as `preview-stats.json` (`true`: into the output). */
  statsJson?: string | boolean | undefined;
  /** Build for `test --coverage` (see `bundlePreview`). */
  coverage?: boolean | undefined;
};

export async function buildStatic(opts: BuildOptions = {}): Promise<BuildResult> {
  const { cwd, quiet, statsJson, coverage, ...overrides } = opts;
  const t0 = performance.now();
  const config = await loadConfig(cwd, overrides);
  const { index, files, errors } = await buildIndex(config);
  if (errors.length > 0) throw new BuildError(errors);

  // Bun caches directory listings for the whole process, and both bundles look into the cache dir.
  // Every generated file has to exist before either bundle starts: otherwise the one that starts
  // first can cache the folder without the other's entry ("Could not resolve ./../preview.ts").
  const page = await writePreviewHtml(config, files);
  if (!config.previewOnly) await writeManagerEntry(config);
  // Storybook 11's manifests for AI agents (`features.componentsManifest`, on unless `false`),
  // read from the sources while Bun bundles
  const manifests =
    config.features.componentsManifest === false ? undefined : buildManifests(config, index);
  const [preview, manager, astro] = await Promise.all([
    bundlePreview(config, page, 'production', coverage === true),
    config.previewOnly ? undefined : buildManager(config),
    prerenderAstro(config, files),
  ]);

  // the compile cache keeps what this build used (edits would otherwise pile up in it)
  await pruneCompileCache(config.root);
  await rm(config.outDir, { recursive: true, force: true });
  await mkdir(config.outDir, { recursive: true });
  await copyStaticDirs(config.staticDirs, config.outDir);

  const written: string[] = [];
  const write = async (path: string, data: Blob | string): Promise<void> => {
    const full = join(config.outDir, path);
    await mkdir(dirname(full), { recursive: true });
    await Bun.write(full, data);
    written.push(path);
  };
  await Promise.all([
    ...(manager === undefined ? [] : [write('index.html', managerHtml(config, false, manager))]),
    write('iframe.html', preview.html),
    write('index.json', JSON.stringify(index)),
    ...[...(manager?.files ?? []), ...preview.files].map(([path, blob]) => write(path, blob)),
    ...[...astro].map(([path, json]) => write(path, json)),
    ...[...((await manifests) ?? [])].map(([path, text]) => write(path, text)),
  ]);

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
    const total = written.reduce((sum, p) => sum + Bun.file(join(config.outDir, p)).size, 0);
    const out = relative(process.cwd(), config.outDir);
    const detail = log.dim(`(${(total / 1024).toFixed(0)} KB, ${ms} ms)`);
    log.info(
      `built ${log.bold(String(stories))} stories → ${log.bold(out === '' ? '.' : out)} ${detail}`,
    );
  }
  return {
    outDir: config.outDir,
    root: config.root,
    coverage: config.coverage,
    index,
    files: written.toSorted(),
    ms,
  };
}

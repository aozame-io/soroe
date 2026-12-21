import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import { writeManagerEntry } from './addonEntries';
import { BuildError, buildManager, bundlePreview, managerHtml, writePreviewHtml } from './builder';
import { loadConfig, type UserConfig } from './config';
import { prerenderAstro } from './frameworks/astro/server';
import { buildIndex } from './indexer';
import { log } from './log';
import type { StoryIndex } from './types';

export type BuildResult = {
  outDir: string;
  index: StoryIndex;
  files: string[];
  ms: number;
};

/** Build a fully static catalog (deployable to any static host). */
export async function buildStatic(
  opts: Partial<UserConfig> & { cwd?: string | undefined; quiet?: boolean | undefined } = {},
): Promise<BuildResult> {
  const { cwd, quiet, ...overrides } = opts;
  const t0 = performance.now();
  const config = await loadConfig(cwd, overrides);
  const { index, files, errors } = await buildIndex(config);
  if (errors.length > 0) throw new BuildError(errors);

  // Bun caches directory listings for the whole process, and both bundles look into the cache dir.
  // Every generated file has to exist before either bundle starts: otherwise the one that starts
  // first can cache the folder without the other's entry ("Could not resolve ./../preview.ts").
  const page = await writePreviewHtml(config, files);
  await writeManagerEntry(config);
  const [preview, manager, astro] = await Promise.all([
    bundlePreview(config, page, 'production'),
    buildManager(config),
    prerenderAstro(config, files),
  ]);

  await rm(config.outDir, { recursive: true, force: true });
  await mkdir(config.outDir, { recursive: true });
  if (config.staticDir !== undefined)
    await cp(config.staticDir, config.outDir, { recursive: true });

  const written: string[] = [];
  const write = async (path: string, data: Blob | string): Promise<void> => {
    const full = join(config.outDir, path);
    await mkdir(dirname(full), { recursive: true });
    await Bun.write(full, data);
    written.push(path);
  };
  await Promise.all([
    write('index.html', managerHtml(config, false, manager)),
    write('iframe.html', preview.html),
    write('index.json', JSON.stringify(index)),
    ...[...manager.files, ...preview.files].map(([path, blob]) => write(path, blob)),
    ...[...astro].map(([path, json]) => write(path, json)),
  ]);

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
  return { outDir: config.outDir, index, files: written.toSorted(), ms };
}

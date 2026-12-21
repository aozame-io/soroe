import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import { BuildError, buildManager, buildPreview, managerHtml, previewHtml } from './builder';
import { loadConfig, type UserConfig } from './config';
import { buildIndex } from './indexer';
import { log } from './log';
import type { StoryIndex } from './types';

export type BuildResult = {
  outDir: string;
  index: StoryIndex;
  files: string[];
  ms: number;
}

/** Build a fully static catalog (deployable to any static host). */
export async function buildStatic(
  opts: Partial<UserConfig> & { cwd?: string; quiet?: boolean } = {},
): Promise<BuildResult> {
  const { cwd, quiet, ...overrides } = opts;
  const t0 = performance.now();
  const config = await loadConfig(cwd, overrides);
  const { index, files, errors } = await buildIndex(config);
  if (errors.length > 0) throw new BuildError(errors);

  const [preview, managerJs, manager] = await Promise.all([
    buildPreview(config, files, 'production'),
    buildManager(),
    managerHtml(config, false),
  ]);

  await rm(config.outDir, { recursive: true, force: true });
  await mkdir(config.outDir, { recursive: true });
  if (config.staticDir) await cp(config.staticDir, config.outDir, { recursive: true });

  const written: string[] = [];
  const write = async (path: string, data: Blob | string) => {
    const full = join(config.outDir, path);
    await mkdir(dirname(full), { recursive: true });
    await Bun.write(full, data);
    written.push(path);
  };
  await Promise.all([
    write('index.html', manager),
    write('manager.js', managerJs),
    write('iframe.html', await previewHtml(config, preview.css)),
    write('index.json', JSON.stringify(index)),
    ...[...preview.files].map(([path, blob]) => write(path, blob)),
  ]);

  const ms = Math.round(performance.now() - t0);
  if (!quiet) {
    const stories = Object.values(index.entries).filter((e) => e.type === 'story').length;
    let total = 0;
    for (const p of written) total += Bun.file(join(config.outDir, p)).size;
    log.info(
      `built ${log.bold(String(stories))} stories → ${log.bold(relative(process.cwd(), config.outDir) || '.')} ${log.dim(`(${(total / 1024).toFixed(0)} KB, ${ms} ms)`)}`,
    );
  }
  return { outDir: config.outDir, index, files: written.sort(), ms };
}

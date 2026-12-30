/**
 * Bundles one web worker of a Vite project, and sends it to its parent. It runs as a process of its own:
 * in Bun 1.5 a `Bun.build` started by a plugin of another one never ends.
 *
 * usage: bun workerBuild.ts '{"file": "…", "root": "…", "configDir": "…", "mode": "production"}'
 */
import { resolve } from 'node:path';

import { picklist } from '#vendor/valibot.js';

import { withVite } from '.';
import { loadConfig } from '../../server/config/config';
import { fieldsOf } from '../../shared/model/lists';
import { Path } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';
import { BuildError, formatLog } from '../bundler/buildError';
import { vitePlugin } from './plugin';
import type { Mode } from './types';

/** A worker script with everything it imports, in one file. */
export async function buildWorker(
  file: string,
  { root, configDir, mode }: { root: string; configDir: string | undefined; mode: Mode },
): Promise<{ code: string; inputs: string[] }> {
  const config = await withVite(await loadConfig(root, { configDir }), mode);
  const result = await Bun.build({
    entrypoints: [file],
    target: 'browser',
    // Runs in classic and in module workers
    format: 'iife',
    minify: mode === 'production',
    define: { 'process.env.NODE_ENV': JSON.stringify(mode), ...config.define },
    plugins: config.vite === undefined ? [] : [vitePlugin(config.vite, config)],
    metafile: true,
    throw: false,
  });
  const script = result.outputs.find((o) => o.kind === 'entry-point');
  if (!result.success || script === undefined)
    throw new BuildError(result.logs.map((l) => formatLog(l)));
  const inputs = Object.keys(result.metafile?.inputs ?? {}).map((path) => resolve(path));
  return { code: await script.text(), inputs: [file, ...inputs] };
}

const Order = fieldsOf({
  file: Path,
  root: Path,
  configDir: Path,
  mode: picklist(['development', 'production']),
});

/** Bundles what `input` (JSON) names and sends it to the parent process; prints why it cannot, and gives 1. */
export async function answer(input: string): Promise<number> {
  const { file = '', root = '', configDir, mode = 'development' } = readJson(Order, input) ?? {};
  try {
    const bundle = await buildWorker(file, { root, configDir, mode });
    const sent = Promise.withResolvers<unknown>();
    process.send?.(bundle, undefined, undefined, sent.resolve);
    await sent.promise;
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

// A plugin may have left something open, so the process is ended
// oxlint-disable-next-line unicorn/no-process-exit -- このファイル自身がプロセスの入口
if (import.meta.main) process.exit(await answer(process.argv[2] ?? '{}'));

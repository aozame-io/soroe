/**
 * The project's `next.config.*`, for the settings that change what components see in the browser.
 * Storybook reads it with Next.js's own loader; soroe imports it directly, so that the plugin's
 * setup can stay synchronous (Bun's dev server requires that) and Next.js need not start.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの setup とプリセットは同期で答える
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { isRecord } from '../../../shared/guards';
import { log } from '../../../shared/log';
import { Table } from '../../../shared/model/lists';
import { noting } from '../../../shared/model/notes';
import { read, readJson } from '../../../shared/model/read';
import { ownPath } from '../../../shared/ownPaths';
import { STORIES_ENV } from '../../bundler/devBunfig';
import { NextConfigModel } from './nextModel';

/** Storybook's framework option `image`: which image imports become Next.js's image objects. */
export type ImageFilter = {
  includeFiles?: string | string[] | undefined;
  excludeFiles?: string | string[] | undefined;
};

/** What the preset (`nextjs({ ... })`) tells the bundler plugin, which only knows the project root. */
export type NextSettings = { configPath?: string | undefined; image?: ImageFilter | undefined };

// On globalThis: Bun may load the plugin apart from the config file's copy of this module
const KEY = Symbol.for('soroe.nextjs.settings');
function settings(): Map<string, NextSettings> {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (existing instanceof Map) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのは下の setNextSettings だけ
    return existing as Map<string, NextSettings>;
  }
  const created = new Map<string, NextSettings>();
  Reflect.set(globalThis, KEY, created);
  return created;
}

export function setNextSettings(root: string, value: NextSettings): void {
  settings().set(resolve(root), value);
}

export const nextSettings = (root: string): NextSettings => settings().get(resolve(root)) ?? {};

const FILES = ['js', 'mjs', 'ts', 'mts'].map((ext) => `next.config.${ext}`);

/** Next.js's phase names: what a config written as a function is called with. */
function phase(): string {
  if (process.env.NODE_ENV === 'test') return 'phase-test';
  // Set on the process that `soroe dev` starts
  return process.env[STORIES_ENV] === undefined
    ? 'phase-production-build'
    : 'phase-development-server';
}

/** The config object in a module: the default export, called when it is a function. */
export function callConfig(mod: unknown, currentPhase: string): unknown {
  const config = isRecord(mod) && 'default' in mod ? mod['default'] : mod;
  if (typeof config !== 'function') return config;
  return Reflect.apply(config, undefined, [currentPhase, { defaultConfig: {} }]);
}

/** Configs that need waiting for (`async` ones) are read by another process, which can be waited for. */
function readInProcess(file: string): unknown {
  const script = ownPath('#internal/compile/frameworks/nextjs/readConfig');
  const result = Bun.spawnSync([process.execPath, script, file, phase()], {
    cwd: dirname(file),
    env: { ...process.env, BUN_BE_BUN: '1' },
    stderr: 'pipe',
  });
  if (!result.success) throw new Error(result.stderr.toString().trim());
  // The config may print on its own: the last line is ours
  return readJson(Table, result.stdout.toString().trimEnd().split('\n').at(-1) ?? '');
}

function load(file: string): unknown {
  let config: unknown;
  try {
    config = callConfig(import.meta.require(file), phase());
  } catch (error) {
    // `require` refuses modules with a top-level await
    if (!/async module|top-level await/iu.test(String(error))) throw error;
    return readInProcess(file);
  }
  if (!(config instanceof Promise)) return config;
  const settled: unknown = Bun.peek(config);
  if (!(settled instanceof Promise)) return settled;
  void Promise.allSettled([config]); // the other process reports a failure
  return readInProcess(file);
}

/** What `NextConfigModel` gives, written out: it is public, and must not name Valibot, which users do not install. */
export type NextConfig = {
  basePath?: string | undefined;
  trailingSlash?: boolean | undefined;
  skipTrailingSlashRedirect?: boolean | undefined;
  publicRuntimeConfig?: Record<string, unknown> | undefined;
  images?: { disableStaticImages?: boolean | undefined } | undefined;
  sassOptions?: Record<string, unknown> | undefined;
  env?: Record<string, unknown> | undefined;
};

const configs = new Map<string, NextConfig>();

/** The `next.config` of the project at `root` (or the preset's `nextConfigPath`), `{}` without one. */
export function nextConfig(root: string): NextConfig {
  const { configPath } = nextSettings(root);
  const file =
    configPath === undefined
      ? FILES.map((name) => join(root, name)).find((path) => existsSync(path))
      : resolve(root, configPath);
  if (file === undefined) return {};
  const known = configs.get(file);
  if (known !== undefined) return known;
  let config: NextConfig = {};
  try {
    const value = load(file);
    const { result, notes } = noting(() => read(NextConfigModel, value));
    notes.forEach((note) => {
      log.warn(`${file}: ${note}`);
    });
    config = result ?? {};
  } catch (error) {
    if (configPath !== undefined && !existsSync(file))
      throw new Error(`nextjs: nextConfigPath ${file} does not exist`, { cause: error });
    log.warn(`cannot read ${file}, so its settings are not used: ${String(error)}`);
  }
  configs.set(file, config);
  return config;
}

/** `env` of the config as bundler `define`s, as `next build` inlines it. */
export function configEnv({ env = {} }: NextConfig): Record<string, string> {
  return Object.fromEntries(
    Object.entries(env)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => {
        if (/^(?:NODE_|__)./iu.test(key))
          throw new Error(`The key "${key}" under "env" in next.config is not allowed.`);
        return [`process.env.${key}`, JSON.stringify(value)];
      }),
  );
}

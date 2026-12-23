/**
 * Vite projects: finds the Vite config, and puts what it says into the catalog's config. The code that
 * reads it (project.ts) is loaded only where there is one.
 */
import { join, resolve } from 'node:path';

import type { BunPlugin } from 'bun';

import type { ViteServe } from '../bundler/devBunfig';
import type { ResolvedConfig } from '../config/config';
import { log } from '../log';
import { isFile } from '../styles/resolve';
import type { Plugin } from './filter';
import { buildOptions } from './serverOptions';

export type Mode = 'development' | 'production';
export type Alias = { find: string | RegExp; replacement: string };

export type ViteProject = {
  /** Vite's `root` (`import.meta.glob('/src/…')` starts there); the config's folder by default. */
  root: string;
  mode: Mode;
  /** The project's Vite. */
  vite: Record<string, unknown>;
  /** The resolved config, which plugins get to see. */
  resolved: Record<string, unknown>;
  /** The project's plugins whose hooks run here, in Vite's order. */
  plugins: Plugin[];
  aliases: Alias[];
  /** False when the config says `build.minify: false`. */
  minify: boolean;
  /** `define` and `import.meta.env`, as code. */
  define: Record<string, string>;
  /** `css`: preprocessor options, PostCSS settings and CSS Modules. */
  css: Record<string, unknown>;
  /** The package JSX is imported from (`@emotion/react`), when the config names one. */
  jsxImportSource: string | undefined;
  /** Vite's `publicDir`, when there is one. */
  publicDir: string | undefined;
  /** Bundler plugins of soroe that do the work of the project's Vite plugins (`.vue`, `.svelte`). */
  components: string[];
};

const CONFIG_FILES = ['js', 'mjs', 'ts', 'cjs', 'mts', 'cts'].map((e) => `vite.config.${e}`);

/** The Vite config of `root`: the file `given` names, else `vite.config.*`. */
export function findViteConfig(root: string, given?: string | false): string | undefined {
  if (given === false) return undefined;
  if (given !== undefined) {
    const file = resolve(root, given);
    if (!isFile(file)) throw new Error(`viteConfigPath: there is no ${file}`);
    return file;
  }
  return CONFIG_FILES.map((name) => join(root, name)).find((file) => isFile(file));
}

/** `config` with what the project's Vite config says, under what `soroe.config.*` says itself. */
export async function withVite(config: ResolvedConfig, mode: Mode): Promise<ResolvedConfig> {
  if (config.viteConfig === undefined && config.viteFinal === undefined) return config;
  const { viteProject } = await import('./project');
  const vite = await viteProject(config, mode);
  if (vite === undefined) return config;
  const { publicDir } = vite;
  const usual = join(config.root, 'public');
  const others = config.staticDirs.filter((d) => d.from !== usual);
  return {
    ...config,
    vite,
    define: { ...vite.define, ...config.define },
    plugins: [...config.plugins, ...vite.components],
    staticDirs:
      config.defaultStaticDirs === true && publicDir !== usual
        ? [...others, ...(publicDir === undefined ? [] : [{ from: publicDir, to: '/' }])]
        : config.staticDirs,
  };
}

async function pluginFor(vite: ViteProject, config: ResolvedConfig): Promise<BunPlugin> {
  const { vitePlugin } = await import('./plugin');
  return vitePlugin(vite, config);
}

/**
 * What the bundler needs for the catalog's Vite config: its plugin, and as options where JSX comes
 * from. With `forBuild` (`soroe build`), also `build.sourcemap` and `build.minify: false`, as with
 * Storybook's Vite builder.
 */
export async function viteBundling(
  config: ResolvedConfig,
  forBuild = false,
): Promise<{
  plugins: BunPlugin[];
  options: Pick<Bun.BuildConfig, 'jsx' | 'sourcemap' | 'minify'>;
}> {
  const { vite, renderer } = config;
  const importSource = vite?.jsxImportSource;
  // Storybook's React builders use the automatic JSX runtime whatever tsconfig says (`"jsx": "react"`)
  const automatic = renderer === 'react' || importSource !== undefined;
  const plugins = vite === undefined ? [] : [await pluginFor(vite, config)];
  return {
    plugins,
    options: {
      ...(automatic
        ? { jsx: { runtime: 'automatic', ...(importSource === undefined ? {} : { importSource }) } }
        : {}),
      ...(forBuild ? buildOptions(vite) : {}),
    },
  };
}

/** What the dev server's bunfig takes from the Vite config (src/bundler/devBunfig.ts). */
export const viteServe = (vite: ViteProject | undefined): ViteServe | undefined =>
  vite === undefined
    ? undefined
    : { plugins: vite.components, define: vite.define, jsxImportSource: vite.jsxImportSource };

/** The dev server's watcher: what Vite support made from one of the `changed` files is made again. */
export async function refreshVite(
  config: ResolvedConfig,
  changed: readonly string[],
): Promise<void> {
  if (config.vite === undefined) return;
  const { refreshTexts } = await import('./query');
  await refreshTexts(changed);
  if (config.viteConfig !== undefined && changed.includes(config.viteConfig))
    log.warn('the Vite config changed: restart the dev server');
}

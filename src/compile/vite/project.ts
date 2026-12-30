/**
 * The project's own Vite config, for the catalog: `vite.config.*` is read with the project's own
 * Vite, which also merges what its plugins add, as Storybook's Vite builder does. Vite is used as a
 * library only: Bun still bundles, and no Vite server or build runs.
 */
// oxlint-disable node/no-sync -- 起動のときに 1 回だけ読む
import { existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

import { unknown } from '#vendor/valibot.js';

import type { ResolvedConfig } from '../../server/config/resolvedConfig';
import { isRecord, stringOr } from '../../shared/guards';
import { log } from '../../shared/log';
import { readJson } from '../../shared/model/read';
import { ownPath } from '../../shared/ownPaths';
import { BuildError } from '../bundler/buildError';
import { fileEnv } from '../frameworks/env';
import type { Plugin } from './filter';
import { registerSteps } from './finish';
import { frameworkPlugins } from './frameworks';
import { applyStyles } from './styles';
import { tsconfigAliases } from './tsconfig';
import type { Alias, Mode, ViteProject } from './types';

/**
 * Plugins of frameworks that take over the app's build. Soroe has its own support for them (or, as
 * in Storybook, none), so they are left out before Vite sees them. `soroe:test` is Soroe's Vitest
 * plugin, in projects that keep both configs in one file.
 */
const LEFT_OUT =
  /^(?:soroe:|vitest|vite-plugin-sveltekit|vite-plugin-svelte|react-router|remix|nuxt|astro|vite-plugin-storybook|storybook:|plugin-csf|tanstack[-:]|@tanstack\/devtools|vite-plugin-cloudflare|rsc:)/u;
/** Plugins whose settings count, but whose work Bun or Soroe does itself. */
const OWN_WORK =
  /^(?:vite:(?:react(?!-babel)|vue$|preact|prefresh)|prefresh|vite:legacy|vite-tsconfig-paths$)/u;
/**
 * Plugins that only write a library's type declarations (vite-plugin-dts, unplugin-dts). What they
 * make is written with Vite's bundle, which never happens here, yet they type-check the whole
 * project on the way: seconds for nothing.
 */
const DECLARATIONS = /^(?:vite:dts|unplugin-dts|vite-plugin-dts)$/u;
/** Plugins that finish their work while Vite writes its bundle, which never happens here. */
const NEEDS_BUNDLE: [prefix: string, advice: string][] = [
  ['unocss:', 'use @unocss/postcss in a PostCSS config'],
  ['@stylexjs/', 'use its PostCSS plugin'],
];

const nameOf = (plugin: Plugin): string => stringOr(plugin['name'], '');

async function flatten(plugins: unknown): Promise<Plugin[]> {
  const settled: unknown = await plugins;
  if (Array.isArray(settled)) {
    const nested = await Promise.all(settled.map((p) => flatten(p)));
    return nested.flat();
  }
  return isRecord(settled) ? [settled] : [];
}

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

function call(target: Record<string, unknown>, name: string, args: unknown[]): unknown {
  const fn = target[name];
  if (typeof fn !== 'function') throw new Error(`this version of Vite has no ${name}()`);
  return Reflect.apply(fn, target, args);
}

async function importVite(from: string): Promise<Record<string, unknown>> {
  let path: string;
  try {
    path = await Bun.resolve('vite', from);
  } catch {
    try {
      // Astro brings Vite, and a strict package manager keeps it out of the project's own reach
      path = await Bun.resolve('vite', dirname(await Bun.resolve('astro/package.json', from)));
    } catch {
      throw new Error('Vite is not installed in this project');
    }
  }
  const mod: unknown = await import(path);
  return record(mod);
}

/** What `vite.config.*` exports, for `mode`. */
async function readConfig(file: string, mode: Mode): Promise<Record<string, unknown>> {
  const mod: unknown = await import(file);
  let config: unknown = isRecord(mod) && 'default' in mod ? mod['default'] : mod;
  if (typeof config === 'function')
    // `build` in both modes: plugins that expect a running Vite server stay out
    config = Reflect.apply(config, undefined, [
      { command: 'build', mode, isSsrBuild: false, isPreview: false },
    ]);
  return record(await config);
}

const NAME = /^[\w$]+(?:\.[\w$]+)*$/u;

/** `define` may put any value into the code: what matters is only that it is JSON. */
const AnyJson = unknown();

/** A value of `define` as code; undefined for what no bundler can put in. */
function asCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return JSON.stringify(value);
  if (NAME.test(value)) return value;
  return readJson(AnyJson, value) === undefined ? undefined : value;
}

/** `define`, and `import.meta.env` from the `.env` files (`envDir`, `envPrefix`) and the mode. */
function defines(resolved: Record<string, unknown>, mode: Mode): Record<string, string> {
  const own: Record<string, string> = {};
  const env: Record<string, unknown> = {
    ...record(resolved['env']),
    MODE: mode,
    DEV: mode === 'development',
    PROD: mode === 'production',
    SSR: false,
    // A catalog can be put in any folder of a site, so its files are found from the page
    BASE_URL: mode === 'development' ? '/' : './',
  };
  Object.entries(record(resolved['define'])).forEach(([key, value]) => {
    const code = NAME.test(key) && key !== 'process.env.NODE_ENV' ? asCode(value) : undefined;
    if (code === undefined) return;
    own[key] = code;
    const name = /^import\.meta\.env\.(?<name>[\w$]+)$/u.exec(key)?.groups?.['name'];
    if (name !== undefined && !NAME.test(code)) env[name] = readJson(AnyJson, code);
  });
  return {
    'import.meta.env': JSON.stringify(env),
    ...Object.fromEntries(
      Object.entries(env)
        .filter(([key]) => NAME.test(key))
        .map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]),
    ),
    ...own,
  };
}

function aliasesOf(resolved: Record<string, unknown>): Alias[] {
  const { alias } = record(resolved['resolve']);
  const entries: unknown[] = Array.isArray(alias) ? alias : [];
  return entries.flatMap((entry): Alias[] => {
    if (!isRecord(entry) || typeof entry['replacement'] !== 'string') return [];
    const { find, replacement } = entry;
    // Vite's own aliases, for the modules of its dev client
    if (String(find).includes('@vite')) return [];
    return typeof find === 'string' || find instanceof RegExp ? [{ find, replacement }] : [];
  });
}

/** Soroe's own loaders for components, unless the project's bunfig lists one already. */
function componentLoaders(plugins: Plugin[], listed: readonly string[]): string[] {
  const has = (...names: Parameters<typeof ownPath>): boolean =>
    names.some((n) => listed.includes(ownPath(n)));
  const uses = (name: RegExp): boolean => plugins.some((p) => name.test(nameOf(p)));
  const out: string[] = [];
  const vue = ownPath('#internal/compile/plugins/vue');
  if (
    uses(/^vite:vue$/u) &&
    !has('#internal/compile/plugins/vue') &&
    !has('#internal/compile/frameworks/nuxt/plugin')
  )
    out.push(vue);
  // SvelteKit needs more than its components compiled: its preset and plugin
  if (
    uses(/^vite-plugin-svelte(?!kit)/u) &&
    !uses(/^vite-plugin-sveltekit/u) &&
    !has('#internal/compile/plugins/svelte')
  )
    out.push(ownPath('#internal/compile/plugins/svelte'));
  return out;
}

const jsxSource = (resolved: Record<string, unknown>): string | undefined =>
  // Vite 8 has `oxc`, older versions `esbuild`
  stringOr(record(record(resolved['oxc'])['jsx'])['importSource']) ??
  stringOr(record(resolved['esbuild'])['jsxImportSource']);

/**
 * Runs `work` without the variables that Bun took from the `.env` files at its start. It reads those
 * of `development` whatever the mode is, and Vite prefers the process's variables to its own files.
 */
async function withoutEnvFiles<T>(root: string, work: () => Promise<T>): Promise<T> {
  const taken = Object.entries(fileEnv(root)).filter(([key, value]) => process.env[key] === value);
  taken.forEach(([key]) => void Reflect.deleteProperty(process.env, key));
  try {
    return await work();
  } finally {
    taken.forEach(([key, value]) => {
      process.env[key] ??= value;
    });
  }
}

async function read(config: ResolvedConfig, mode: Mode): Promise<ViteProject | undefined> {
  const { root, viteConfig: file, viteFinal } = config;
  if (file === undefined && viteFinal === undefined) return undefined;
  const dir = file === undefined ? root : dirname(file);
  const vite = await importVite(dir);
  const fromFile = file === undefined ? {} : await readConfig(file, mode);
  const raw = record(
    (await viteFinal?.(fromFile, {
      configType: mode === 'development' ? 'DEVELOPMENT' : 'PRODUCTION',
    })) ?? fromFile,
  );
  const all = await flatten(raw['plugins']);
  const viteRoot = resolve(dir, stringOr(raw['root'], '.'));
  const plugins = [
    ...all.filter((p) => !LEFT_OUT.test(nameOf(p))),
    // What a component needs of the frameworks that were left out
    ...(await frameworkPlugins(
      all.map((p) => nameOf(p)),
      config,
      viteRoot,
      vite,
    )),
  ];
  const resolved = record(
    await call(vite, 'resolveConfig', [
      {
        ...raw,
        root: viteRoot,
        configFile: false,
        logLevel: 'warn',
        mode,
        plugins,
        // Bun minifies: plugins that would do it (Tailwind) need not
        build: { ...record(raw['build']), minify: false, cssMinify: false },
      },
      'build',
      mode,
      mode,
    ]),
  );
  // Vite's own plugins are in the resolved list too: only the project's are run here
  const own = new Set(plugins);
  const hooks = (Array.isArray(resolved['plugins']) ? resolved['plugins'] : []).filter(
    (p): p is Plugin =>
      isRecord(p) && own.has(p) && !OWN_WORK.test(nameOf(p)) && !DECLARATIONS.test(nameOf(p)),
  );
  NEEDS_BUNDLE.forEach(([prefix, advice]) => {
    if (hooks.some((p) => nameOf(p).startsWith(prefix)))
      log.warn(`${prefix.replace(/[:/]$/u, '')}'s Vite plugin needs Vite's own build: ${advice}`);
  });
  const publicDir = stringOr(resolved['publicDir'], '');
  const project: ViteProject = {
    root: viteRoot,
    mode,
    vite,
    resolved,
    plugins: hooks,
    aliases: [...aliasesOf(resolved), ...tsconfigAliases(resolved, viteRoot)],
    minify: record(raw['build'])['minify'] !== false,
    define: defines(resolved, mode),
    css: record(resolved['css']),
    jsxImportSource: jsxSource(resolved),
    publicDir: publicDir !== '' && existsSync(publicDir) ? publicDir : undefined,
    components: componentLoaders(all, config.plugins),
  };
  applyStyles(project, root);
  registerSteps(project, root);
  return project;
}

// On globalThis: Bun may load the dev server's plugins apart from the server's copy of this module
const PROJECTS = Symbol.for('soroe.vite.projects');

function projects(): Map<string, Promise<ViteProject | undefined>> {
  const existing: unknown = Reflect.get(globalThis, PROJECTS);
  if (existing instanceof Map)
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのは viteProject だけ
    return existing as Map<string, Promise<ViteProject | undefined>>;
  const created = new Map<string, Promise<ViteProject | undefined>>();
  Reflect.set(globalThis, PROJECTS, created);
  return created;
}

async function readOrExplain(config: ResolvedConfig, mode: Mode): Promise<ViteProject | undefined> {
  const { root, viteConfig: file } = config;
  try {
    return await withoutEnvFiles(root, () => read(config, mode));
  } catch (error) {
    const name = file === undefined ? 'viteFinal' : relative(root, file);
    const reason = error instanceof Error ? (error.stack ?? error.message) : String(error);
    throw new BuildError([
      `cannot read ${name}: ${reason}\nTo leave it out of the catalog, set viteConfigPath: false in soroe.config.ts`,
    ]);
  }
}

/** The project's Vite settings, read once per process and mode; undefined when it has none. */
export function viteProject(config: ResolvedConfig, mode: Mode): Promise<ViteProject | undefined> {
  const { root, viteConfig: file } = config;
  const key = [root, config.configDir ?? '', file ?? '', mode].join('\0');
  const known = projects();
  let project = known.get(key);
  if (project === undefined) {
    project = readOrExplain(config, mode);
    known.set(key, project);
  }
  return project;
}

/**
 * The project as its own Nuxt sees it (./readNuxt.ts), for the preset and the bundler plugin:
 * auto-imports, components, aliases, runtime config and generated modules, with every layer and
 * module of `nuxt.config` applied.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの setup とプリセットは同期で答える
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { packageDir } from '../../bundler/singleCopy';
import { isRecord } from '../../guards';
import { log } from '../../log';
import { ownPath } from '../../ownPaths';
import { POSTCSS_CONFIG_ENV } from '../../styles/postcssConfig';
import { setStyleAliases } from '../../styles/resolve';

export type NuxtSettings = {
  /** Modules of `nuxt.config` that the catalog leaves out. */
  disabledModules?: string[] | undefined;
};
export type RouteRecord = { path: string; name?: string; children?: RouteRecord[] };
type NuxtImport = { name: string; as: string; from: string; priority: number };
export type NuxtComponent = { name: string; filePath: string; export: string; mode: string };

export type NuxtManifest = {
  root: string;
  /** The `nuxt` package. */
  nuxtDir: string;
  /** Where `#build/*` is. */
  buildDir: string;
  srcDir: string;
  /** The folder of the project and of each layer. */
  layers: string[];
  publicDirs: string[];
  alias: Record<string, string>;
  /** Constants that `nuxt.config` (`vite.define`) and the modules put into the code. */
  define: Record<string, string>;
  /** `vite.css.preprocessorOptions.scss`. */
  sass: Record<string, unknown>;
  /** Whether the build dir has a PostCSS config (`postcss.plugins` of `nuxt.config`, Tailwind). */
  postcss: boolean;
  imports: NuxtImport[];
  components: NuxtComponent[];
  /** Composables whose calls get a generated key when they have fewer arguments than this. */
  keyed: { name: string; argumentLength: number }[];
  warnings: string[];
  watched: { sources: string[]; dirs: string[] };
};

/** Hands the manifest to the process that `soroe dev` starts, so Nuxt is loaded once per run. */
const MANIFEST_ENV = 'SOROE_NUXT_MANIFEST';

type Known = { manifest: NuxtManifest; settings: NuxtSettings; print: string };

// On globalThis: Bun may load the plugin apart from the config file's copy of this module
const KEY = Symbol.for('soroe.nuxt.projects');
function projects(): Map<string, Known> {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (existing instanceof Map) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのはこのファイルだけ
    return existing as Map<string, Known>;
  }
  const created = new Map<string, Known>();
  Reflect.set(globalThis, KEY, created);
  return created;
}

/** Whether the project has Nuxt installed; without it the plugin imitates the basics. */
export const hasNuxt = (root: string): boolean => packageDir('nuxt', root) !== undefined;

const buildDirOf = (root: string): string => join(root, 'node_modules', '.cache', 'soroe', 'nuxt');

const transpiler = new Bun.Transpiler({ loader: 'tsx' });
const exported = new Map<string, { time: number; names: string }>();

/** What a file exports, read again when the file was saved. */
function exportsOf(file: string): string {
  const time = statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;
  const known = exported.get(file);
  if (known?.time === time) return known.names;
  let names = '';
  try {
    names = transpiler.scan(readFileSync(file, 'utf8')).exports.join(',');
  } catch {
    // A folder, not a script, or being typed: its name is enough
  }
  exported.set(file, { time, names });
  return names;
}

/** Every file below a folder; none when it does not exist. */
function filesIn(dir: string): string[] {
  try {
    return readdirSync(dir, { recursive: true, encoding: 'utf8' }).toSorted();
  } catch {
    return [];
  }
}

/**
 * Changes when an auto-import, a component, a plugin, a layout or a page comes or goes.
 */
function fingerprint({ watched }: NuxtManifest): string {
  const parts: string[] = [];
  watched.dirs.forEach((dir) => {
    parts.push(dir, ...filesIn(dir));
  });
  watched.sources.forEach((dir) => {
    filesIn(dir).forEach((name) => {
      const file = join(dir, name);
      parts.push(`${file}:${exportsOf(file)}`);
    });
  });
  return Bun.hash(parts.join('\n')).toString(36);
}

function parse(file: string): NuxtManifest {
  const value: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isRecord(value)) throw new Error(`${file} is not a manifest`);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 書くのは readNuxt.ts だけ
  return value as NuxtManifest;
}

const command = (root: string, settings: NuxtSettings): string[] => [
  process.execPath,
  ownPath('#internal/frameworks/nuxt/readNuxt'),
  root,
  buildDirOf(root),
  JSON.stringify(settings),
];

const spawnOptions = (root: string) => ({
  cwd: root,
  env: { ...process.env, BUN_BE_BUN: '1' },
  stdout: 'ignore' as const,
  stderr: 'pipe' as const,
});

const failed = (stderr: string): Error =>
  new Error(`nuxt: Nuxt cannot load this project, so neither can the catalog.\n${stderr.trim()}`);

function keep(root: string, manifest: NuxtManifest, settings: NuxtSettings): NuxtManifest {
  projects().set(root, { manifest, settings, print: fingerprint(manifest) });
  setStyleAliases(root, manifest.alias);
  if (manifest.postcss)
    process.env[POSTCSS_CONFIG_ENV] = join(manifest.buildDir, '.postcssrc.json');
  return manifest;
}

/** The project's manifest. Nuxt is loaded on the first call. */
export function nuxtProject(from: string, settings?: NuxtSettings): NuxtManifest {
  const root = resolve(from);
  const known = projects().get(root);
  if (known !== undefined) return known.manifest;
  const file = join(buildDirOf(root), 'manifest.json');
  if (process.env[MANIFEST_ENV] === file) return keep(root, parse(file), settings ?? {});
  const result = Bun.spawnSync(command(root, settings ?? {}), spawnOptions(root));
  if (!result.success) throw failed(result.stderr.toString());
  process.env[MANIFEST_ENV] = file;
  const manifest = parse(file);
  manifest.warnings.forEach((warning) => {
    log.warn(`nuxt: ${warning}`);
  });
  return keep(root, manifest, settings ?? {});
}

let refreshing: Promise<NuxtManifest> | undefined;
let checked = 0;

async function refresh(root: string, known: Known): Promise<NuxtManifest> {
  const child = Bun.spawn(command(root, known.settings), spawnOptions(root));
  const [stderr, code] = await Promise.all([new Response(child.stderr).text(), child.exited]);
  if (code !== 0) throw failed(stderr);
  return keep(root, parse(join(buildDirOf(root), 'manifest.json')), known.settings);
}

/** The manifest, read again when files it depends on came or went (looked at again after 20 ms). */
export async function currentProject(from: string): Promise<NuxtManifest> {
  const root = resolve(from);
  const manifest = nuxtProject(root);
  if (refreshing !== undefined) return refreshing;
  if (performance.now() - checked < 20) return manifest;
  checked = performance.now();
  const known = projects().get(root);
  if (known === undefined || known.print === fingerprint(manifest)) return manifest;
  refreshing = refresh(root, known);
  try {
    return await refreshing;
  } finally {
    refreshing = undefined;
  }
}

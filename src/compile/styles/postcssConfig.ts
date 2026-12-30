/**
 * The project's PostCSS config, found and read as Vite does for Storybook (`postcss-load-config`):
 * `postcss.config.*`, `.postcssrc*` or `postcss` in package.json, from the project folder up to the
 * workspace root. Plugins may also be listed by name (`['@tailwindcss/postcss', ['name', options]]`),
 * the form of Next.js, which Storybook's Next.js framework accepts too.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの setup は同期なので、設定があるかはそこで同期に見る
import { existsSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

import { unknown, type InferOutput } from '#vendor/valibot.js';

import { isRecord, stringOr } from '../../shared/guards';
import { fieldsOf, Table } from '../../shared/model/lists';
import { packageFile } from '../bundler/packageJson';
import { isFile } from './resolve';
import { styleSettings } from './settings';

const EXTENSIONS = ['ts', 'cts', 'mts', 'js', 'cjs', 'mjs'];
const PLACES = [
  'package.json',
  '.postcssrc',
  ...['json', 'yaml', 'yml', ...EXTENSIONS].map((e) => `.postcssrc.${e}`),
  ...EXTENSIONS.map((e) => `postcss.config.${e}`),
];

/** The config a framework brings (Nuxt's `postcss.plugins`), for projects without a file of their own. */
export const POSTCSS_CONFIG_ENV = 'SOROE_POSTCSS_CONFIG';

type Processor = {
  process: (
    css: string,
    options: Record<string, unknown>,
  ) => PromiseLike<{ css: string; messages: Record<string, unknown>[]; warnings: () => unknown[] }>;
};

export type PostcssConfig = {
  file: string;
  postcss: (plugins: unknown[]) => Processor;
  plugins: unknown[];
  /** `parser`, `syntax`, `stringifier`. */
  options: Record<string, unknown>;
};

/** Of the workspaces, only whether there are any counts. */
const PackageTools = fieldsOf({ workspaces: unknown(), postcss: Table });
const packageTools = (dir: string): InferOutput<typeof PackageTools> =>
  packageFile(PackageTools, dir) ?? {};

/** The folder where the search ends: the workspace root, or the project itself outside a workspace. */
function workspaceRoot(root: string): string {
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder, and stops at the root of the workspace
  for (let dir = root; ; dir = dirname(dir)) {
    if (['pnpm-workspace.yaml', 'lerna.json'].some((f) => existsSync(join(dir, f)))) return dir;
    if (packageTools(dir).workspaces !== undefined) return dir;
    if (dirname(dir) === dir) return root;
  }
}

/** The PostCSS config file of the project at `root`, if it has one. */
export function findPostcssConfig(root: string): string | undefined {
  const given = process.env[POSTCSS_CONFIG_ENV];
  const { postcss } = styleSettings(root);
  if (typeof postcss === 'object') return undefined; // the settings themselves: no file is looked for
  if (postcss !== undefined) return isFile(postcss) ? postcss : projectConfig(postcss);
  return projectConfig(root) ?? (given?.startsWith(root + sep) === true ? given : undefined);
}

function projectConfig(root: string): string | undefined {
  const stop = workspaceRoot(root);
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder, and stops at the first config
  for (let dir = root; ; dir = dirname(dir)) {
    const name = PLACES.find((place) =>
      place === 'package.json' ? packageTools(dir).postcss !== undefined : isFile(join(dir, place)),
    );
    if (name !== undefined) return join(dir, name);
    if (dir === stop || dirname(dir) === dir) return undefined;
  }
}

/** Default export of a module, or the module (CommonJS). */
async function load(name: string, from: string): Promise<unknown> {
  const mod: unknown = await import(Bun.resolveSync(name, from));
  return isRecord(mod) && 'default' in mod ? mod['default'] : mod;
}

async function readConfig(file: string): Promise<unknown> {
  if (file.endsWith('package.json')) return packageTools(dirname(file)).postcss;
  // YAML covers JSON, which is what a `.postcssrc` without an extension holds
  if (/rc(?:\.json|\.ya?ml)?$/u.test(file)) return Bun.YAML.parse(await Bun.file(file).text());
  // The query makes `soroe dev` read an edited config again
  const mod: unknown = await import(`${file}?t=${String(Date.now())}`);
  return isRecord(mod) && 'default' in mod ? mod['default'] : mod;
}

const hasOptions = (options: unknown): boolean =>
  options !== undefined &&
  options !== null &&
  options !== true &&
  !(isRecord(options) && Object.keys(options).length === 0);

async function pluginOf(name: string, options: unknown, file: string): Promise<unknown> {
  let plugin: unknown;
  try {
    plugin = await load(name, dirname(file));
  } catch (error) {
    throw new Error(`cannot load the PostCSS plugin "${name}" listed in ${file}`, { cause: error });
  }
  if (typeof plugin !== 'function' || !hasOptions(options)) return plugin;
  return Reflect.apply(plugin, undefined, [options]);
}

/** `plugins` in any of its forms: an object of options by name, or a list of plugins, names or pairs. */
async function pluginsOf(value: unknown, file: string): Promise<unknown[]> {
  if (isRecord(value)) {
    const used = Object.entries(value).filter(([, options]) => options !== false);
    return Promise.all(used.map(([name, options]) => pluginOf(name, options, file)));
  }
  if (!Array.isArray(value)) return [];
  const entries: unknown[] = value;
  const plugins = await Promise.all(
    entries.map((entry) => {
      if (typeof entry === 'string') return pluginOf(entry, undefined, file);
      if (Array.isArray(entry) && typeof entry[0] === 'string')
        return entry[1] === false ? undefined : pluginOf(entry[0], entry[1], file);
      return entry;
    }),
  );
  return plugins.filter(Boolean);
}

/** The project's own PostCSS, else the copy one of its plugins depends on (strict node_modules). */
async function postcssOf(root: string, file: string, raw: unknown): Promise<unknown> {
  const names = isRecord(raw)
    ? Object.keys(raw)
    : (Array.isArray(raw) ? raw : []).flatMap((p: unknown) => stringOr(p) ?? []);
  const places = [root, dirname(file)];
  names.forEach((name) => {
    try {
      places.push(dirname(Bun.resolveSync(name, dirname(file))));
    } catch {
      // Reported when the plugin itself is loaded
    }
  });
  // oxlint-disable-next-line no-restricted-syntax -- 先に見つかった 1 つを使う
  for (const from of places) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      return await load('postcss', from);
    } catch {
      // Not there: try the next place
    }
  }
  throw new Error(`${file} needs PostCSS: install it with "bun add -d postcss"`);
}

/** True if stylesheets of `root` are changed before Bun gets them, by PostCSS or a Vite plugin. */
export function hasStyleSteps(root: string): boolean {
  const { postcss, transform } = styleSettings(root);
  return (
    typeof postcss === 'object' || transform !== undefined || findPostcssConfig(root) !== undefined
  );
}

/** The config in `file`, or the one `given` by other settings of the project (a Vite config). */
export async function loadPostcssConfig(
  file: string,
  root: string,
  given?: Record<string, unknown>,
): Promise<PostcssConfig> {
  const exported = given ?? (await readConfig(file));
  const context = { cwd: root, env: process.env.NODE_ENV ?? 'development' };
  const config: unknown =
    typeof exported === 'function' ? await Reflect.apply(exported, undefined, [context]) : exported;
  const settings = isRecord(config) ? config : {};
  const postcss = await postcssOf(root, file, settings['plugins']);
  if (typeof postcss !== 'function') throw new Error(`the postcss package for ${file} is broken`);
  const options = Object.fromEntries(
    await Promise.all(
      ['parser', 'syntax', 'stringifier'].flatMap((key) => {
        const value = settings[key];
        if (value === undefined || value === false) return [];
        return [
          (async (): Promise<[string, unknown]> => [
            key,
            typeof value === 'string' ? await load(value, dirname(file)) : value,
          ])(),
        ];
      }),
    ),
  );
  return {
    file,
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- postcss(plugins) は Processor を返す（PostCSS の API）
    postcss: (plugins) => Reflect.apply(postcss, undefined, [plugins]) as Processor,
    plugins: await pluginsOf(settings['plugins'], file),
    options,
  };
}

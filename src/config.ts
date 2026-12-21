import { isAbsolute, join, resolve } from 'node:path';

import { resolveAddons, type ResolvedAddon } from './addonResolve';
import type {
  AddonEntry,
  Features,
  RendererName,
  TagsOptions,
  UserConfig,
  VisualConfig,
} from './define';
import { isRecord, stringArray, stringOr, stringRecord } from './guards';
import { resolveMocks, toMockSpecs, type MockEntry } from './mocking/modules';
import { ownPath } from './ownPaths';
import { toRefs, type Ref } from './refs';
import { resolveStaticDirs, toStaticDirEntries, type StaticDir } from './staticDirs';
import { DEFAULT_STORIES, type TitleSpec, toStoriesEntries, toTitleSpec } from './storiesSpec';
import type { StorySort, StorySortOrder } from './storySort';
import { toTagsOptions } from './tagsOptions';
import { toVisualSettings, type VisualSettings } from './visualSettings';

export type { UserConfig } from './define';

export type ResolvedConfig = {
  root: string;
  configFile?: string | undefined;
  preview?: string | undefined;
  /** Manager UI file (`addons.setConfig`), like `.storybook/manager.ts`. */
  manager?: string | undefined;
  staticDirs: StaticDir[];
  previewHead: string;
  define: Record<string, string>;
  /** Absolute path to the renderer module. */
  rendererPath: string;
  /**
   * Bundler plugins (absolute paths or package specifiers) listed under
   * `[serve.static] plugins` in the project's bunfig.toml. Bun's dev server reads
   * them from there itself; `build` passes them to `Bun.build`.
   */
  plugins: string[];
  /** Working directory for generated files. */
  cacheDir: string;
  stories: string[];
  docs: string[];
  /** `mdxPluginOptions.mdxCompileOptions` (empty: none, satteri may compile). */
  mdxCompileOptions: Record<string, unknown>;
  renderer: string;
  outDir: string;
  title: string;
  port: number;
  /** The `stories` and `docs` entries, for auto-titles (src/storiesSpec.ts). */
  titleSpecs: TitleSpec[];
  storySort?: StorySort | undefined;
  /** Modules swapped while bundling (config `mocks` + `sb.mock` in the preview file). */
  mocks: MockEntry[];
  /** Built-in features turned off with `false` (Storybook's `features`). */
  features: Features;
  /** Storybook's `tags` options (filter defaults, hidden tags). */
  tags: TagsOptions;
  /** `'react'`: Storybook React addons in the manager (compat mode). */
  managerMode: 'light' | 'react';
  /** Enabled addons (built-ins first), with absolute module paths. */
  addons: ResolvedAddon[];
  /** Composed catalogs (validated `refs`). */
  refs: Ref[];
  /** Defaults for the visual tests of every story (`parameters.visual` overrides them). */
  visual: VisualSettings;
  /** Baseline folder, without the platform folder. */
  visualDir: string;
  visualReportDir: string;
};

const CONFIG_FILES = [
  'web-catalog.config.ts',
  'web-catalog.config.tsx',
  'web-catalog.config.js',
  'web-catalog.config.mjs',
];
const MANAGER_FILES = [
  '.web-catalog/manager.ts',
  '.web-catalog/manager.tsx',
  '.web-catalog/manager.js',
  'catalog.manager.ts',
];
const PREVIEW_FILES = [
  '.web-catalog/preview.ts',
  '.web-catalog/preview.tsx',
  'catalog.preview.ts',
  'catalog.preview.tsx',
];

const BUILTIN_RENDERERS: Record<RendererName, string> = {
  react: ownPath('#internal/renderers/react'),
  vanilla: ownPath('#internal/renderers/vanilla'),
  hono: ownPath('#internal/renderers/hono'),
  preact: ownPath('#internal/renderers/preact'),
  vue: ownPath('#internal/renderers/vue'),
  svelte: ownPath('#internal/renderers/svelte'),
  lit: ownPath('#internal/renderers/lit'),
};

function isBuiltinRenderer(name: string): name is RendererName {
  return Object.hasOwn(BUILTIN_RENDERERS, name);
}

async function firstExisting(root: string, names: string[]): Promise<string | undefined> {
  const found = await Promise.all(
    names.map(async (n) => ((await Bun.file(join(root, n)).exists()) ? n : undefined)),
  );
  const name = found.find((n) => n !== undefined);
  return name === undefined ? undefined : join(root, name);
}

function toMdxPluginOptions(value: unknown): UserConfig['mdxPluginOptions'] {
  if (!isRecord(value)) return undefined;
  const options = value['mdxCompileOptions'];
  return { mdxCompileOptions: isRecord(options) ? options : undefined };
}

/** Reads `web-catalog.config.*` without trusting its shape: unknown keys and wrong types are dropped. */
function toUserConfig(value: unknown): UserConfig {
  if (!isRecord(value)) return {};
  return {
    stories: toStoriesEntries(value['stories']),
    docs: stringArray(value['docs']),
    mdxPluginOptions: toMdxPluginOptions(value['mdxPluginOptions']),
    renderer: stringOr(value['renderer']),
    preview: stringOr(value['preview']),
    manager: stringOr(value['manager']),
    staticDirs: toStaticDirEntries(value['staticDirs']),
    outDir: stringOr(value['outDir']),
    title: stringOr(value['title']),
    port: typeof value['port'] === 'number' ? value['port'] : undefined,
    previewHead: stringOr(value['previewHead']),
    define: stringRecord(value['define']),
    storySort: toStorySort(value['storySort']),
    mocks: toMockSpecs(value['mocks']),
    addons: toAddons(value['addons']),
    framework: toAddons([value['framework']])?.[0],
    features: toFeatures(value['features']),
    tags: toTagsOptions(value['tags']),
    managerMode:
      value['managerMode'] === 'react' || value['managerMode'] === 'light'
        ? value['managerMode']
        : undefined,
    refs: isRecord(value['refs'])
      ? Object.fromEntries(toRefs(value['refs']).map((r) => [r.id, r]))
      : undefined,
    visual: toVisualConfig(value['visual']),
  };
}

function toVisualConfig(value: unknown): VisualConfig | undefined {
  if (value === undefined) return undefined;
  const dir = isRecord(value) ? stringOr(value['dir']) : undefined;
  const reportDir = isRecord(value) ? stringOr(value['reportDir']) : undefined;
  return {
    ...toVisualSettings(value),
    ...(dir === undefined ? {} : { dir }),
    ...(reportDir === undefined ? {} : { reportDir }),
  };
}

function toFeatures(value: unknown): Features | undefined {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === 'boolean'));
}

function toAddons(value: unknown): AddonEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v: unknown): AddonEntry[] => {
    if (typeof v === 'string') return [v];
    if (!isRecord(v) || typeof v['name'] !== 'string') return [];
    return [{ name: v['name'], options: isRecord(v['options']) ? v['options'] : undefined }];
  });
}

function isOrder(value: unknown): value is StorySortOrder {
  return Array.isArray(value) && value.every((v) => typeof v === 'string' || isOrder(v));
}

function toStorySort(value: unknown): StorySort | undefined {
  if (typeof value === 'function') return (a, b) => Number(Reflect.apply(value, undefined, [a, b]));
  if (!isRecord(value)) return undefined;
  const { order, method } = value;
  return {
    ...(isOrder(order) ? { order } : {}),
    ...(method === 'alphabetical' || method === 'configure' ? { method } : {}),
  };
}

export async function loadConfig(
  rootArg = process.cwd(),
  overrides: Partial<UserConfig> = {},
): Promise<ResolvedConfig> {
  const root = resolve(rootArg);
  const configFile = await firstExisting(root, CONFIG_FILES);
  // cache-bust so that `dev` can reload the config
  const mod: unknown =
    configFile === undefined ? {} : await import(`${configFile}?t=${Date.now()}`);
  const fromFile = toUserConfig(isRecord(mod) && 'default' in mod ? mod['default'] : mod);
  const user: UserConfig = { ...fromFile, ...stripUndefined(overrides) };

  const abs = (p: string) => (isAbsolute(p) ? p : join(root, p));
  const preview =
    user.preview === undefined ? await firstExisting(root, PREVIEW_FILES) : abs(user.preview);
  const manager =
    user.manager === undefined ? await firstExisting(root, MANAGER_FILES) : abs(user.manager);
  const rendererName = user.renderer ?? (await detectRenderer(root));
  const rendererPath = resolveRenderer(rendererName, abs);
  const staticDirs = await resolveStaticDirs(user.staticDirs, root);
  const storySpecs = (user.stories ?? DEFAULT_STORIES).map((entry) => toTitleSpec(entry));
  const docs = user.docs ?? ['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}'];

  return {
    root,
    configFile,
    stories: storySpecs.map((s) => s.glob),
    docs,
    titleSpecs: [...storySpecs, ...docs.map((d) => toTitleSpec(d))],
    mdxCompileOptions: user.mdxPluginOptions?.mdxCompileOptions ?? {},
    renderer: rendererName,
    rendererPath,
    plugins: await bunfigPlugins(root),
    preview,
    manager,
    staticDirs,
    outDir: abs(user.outDir ?? 'catalog-static'),
    title: user.title ?? 'Web Catalog',
    port: user.port ?? 6006,
    previewHead: user.previewHead ?? '',
    define: user.define ?? {},
    storySort: user.storySort,
    mocks: await resolveMocks(root, user.mocks ?? [], preview),
    features: user.features ?? {},
    tags: user.tags ?? {},
    managerMode: user.managerMode ?? 'light',
    addons: await resolveAddons(
      root,
      [...(user.framework === undefined ? [] : [user.framework]), ...(user.addons ?? [])],
      user.features ?? {},
      user.managerMode ?? 'light',
    ),
    refs: toRefs(user.refs),
    visual: toVisualSettings(user.visual),
    visualDir: abs(user.visual?.dir ?? '__visual__'),
    visualReportDir: abs(user.visual?.reportDir ?? 'catalog-visual-report'),
    cacheDir: join(root, 'node_modules', '.cache', 'web-catalog'),
  };
}

function resolveRenderer(name: string, abs: (p: string) => string): string {
  if (isBuiltinRenderer(name)) return BUILTIN_RENDERERS[name];
  return name.startsWith('.') || isAbsolute(name) ? abs(name) : name;
}

async function detectRenderer(root: string): Promise<RendererName> {
  const file = Bun.file(join(root, 'package.json'));
  if (!(await file.exists())) return 'vanilla';
  const pkg: unknown = await file.json();
  if (!isRecord(pkg)) return 'vanilla';
  const deps = {
    ...(isRecord(pkg['dependencies']) ? pkg['dependencies'] : {}),
    ...(isRecord(pkg['devDependencies']) ? pkg['devDependencies'] : {}),
  };
  // The first match wins: meta-frameworks often pull in a second one (e.g. preact/compat for React)
  const detected = DETECT.find(([, needs]) => needs.every((dep) => dep in deps));
  return detected?.[0] ?? 'vanilla';
}

const DETECT: [RendererName, string[]][] = [
  ['react', ['react', 'react-dom']],
  ['preact', ['preact']],
  ['vue', ['vue']],
  ['svelte', ['svelte']],
  ['lit', ['lit']],
  ['hono', ['hono']],
];

/** `[serve.static] plugins` from `<root>/bunfig.toml`, resolved against the project. */
export async function bunfigPlugins(root: string): Promise<string[]> {
  const file = Bun.file(join(root, 'bunfig.toml'));
  if (!(await file.exists())) return [];
  const toml: unknown = Bun.TOML.parse(await file.text());
  const serve = isRecord(toml) ? toml['serve'] : undefined;
  const statics = isRecord(serve) ? serve['static'] : undefined;
  const specs = isRecord(statics) ? stringArray(statics['plugins']) : undefined;
  return Promise.all(
    (specs ?? []).map((spec) =>
      spec.startsWith('.') || isAbsolute(spec)
        ? Promise.resolve(resolve(root, spec))
        : Bun.resolve(spec, root),
    ),
  );
}

function stripUndefined(o: Partial<UserConfig>): Partial<UserConfig> {
  const entries: [string, unknown][] = Object.entries(o);
  return Object.fromEntries(entries.filter(([, v]) => v !== undefined));
}

import { isAbsolute, join, resolve } from 'node:path';

import { A11Y_ADDON, resolveAddons, type ResolvedAddon } from './addonResolve';
import { coverageOptions, type CoverageFilter } from './coverage/report';
import { toIndexerHook, type IndexerHook } from './customIndexer';
import type {
  AddonEntry,
  Features,
  RendererName,
  TagsOptions,
  TestBuildOptions,
  UserConfig,
} from './define';
import { isRecord, stringArray } from './guards';
import { setLogLevel, type LogLevel } from './log';
import { resolveMocks, type MockEntry } from './mocking/modules';
import { ownPath } from './ownPaths';
import { toRefs, type Ref } from './refs';
import { resolveStaticDirs, type StaticDir } from './staticDirs';
import { DEFAULT_STORIES, type TitleSpec, toTitleSpec } from './storiesSpec';
import type { StorySort } from './storySort';
import { envDefines, resolveHtml, toUserConfig } from './userConfig';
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
  previewBody: string;
  managerHead: string;
  /** Storybook's `docs.defaultName`: name of generated and unnamed MDX docs pages. */
  docsDefaultName: string;
  /** Storybook's `docs.docsMode` (or `--docs`): only docs in the sidebar. */
  docsMode: boolean;
  /** `build --test`: the docs pages left out (Storybook's `build.test`). */
  testBuild: { disableMDXEntries: boolean; disableAutoDocs: boolean } | undefined;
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
  renderer: string;
  outDir: string;
  title: string;
  port: number;
  /** The `stories` and `docs` entries, for auto-titles (src/storiesSpec.ts). */
  titleSpecs: TitleSpec[];
  storySort?: StorySort | undefined;
  /** Modules swapped while bundling (config `mocks` + `sb.mock` in the preview file). */
  mocks: MockEntry[];
  /**
   * Built-in features turned off with `false` (Storybook's `features`), plus `a11y: false` when
   * @soroe/addon-a11y is not in `addons` (hides the Accessibility panel and the vision filter).
   */
  features: Features & { a11y?: boolean };
  /** Storybook's `tags` options (filter defaults, hidden tags). */
  tags: TagsOptions;
  /** Props of JSX components read at build time (`typescript.reactDocgen` not `false`). */
  docgen: boolean;
  /** `'react'`: Storybook React addons in the manager (compat mode). */
  managerMode: 'light' | 'react';
  /** Enabled addons (built-ins first), with absolute module paths. */
  addons: ResolvedAddon[];
  /** `experimental_indexers` of the addon presets, then of the config. */
  indexers: IndexerHook[];
  /** Composed catalogs (validated `refs`). */
  refs: Ref[];
  /** `test --coverage` file filter: `@storybook/addon-coverage`'s `options.istanbul`. */
  coverage: CoverageFilter;
  /** Defaults for the visual tests of every story (`parameters.visual` overrides them). */
  visual: VisualSettings;
  /** Baseline folder, without the platform folder. */
  visualDir: string;
  visualReportDir: string;
  /** Config `logLevel` (the CLI's `--loglevel` / `--quiet` win). */
  logLevel: LogLevel | undefined;
};

const CONFIG_FILES = ['soroe.config.ts', 'soroe.config.tsx', 'soroe.config.js', 'soroe.config.mjs'];
const MANAGER_FILES = [
  '.soroe/manager.ts',
  '.soroe/manager.tsx',
  '.soroe/manager.js',
  'catalog.manager.ts',
];
const PREVIEW_FILES = [
  '.soroe/preview.ts',
  '.soroe/preview.tsx',
  'catalog.preview.ts',
  'catalog.preview.tsx',
];

const DEFAULT_DOCS = ['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}'];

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

/** Command-line settings on top of the config: `--docs` and `build --test`. */
export type ConfigOverrides = Partial<UserConfig> & {
  docsMode?: boolean | undefined;
  test?: boolean | undefined;
};

export async function loadConfig(
  rootArg = process.cwd(),
  { docsMode, test, ...overrides }: ConfigOverrides = {},
): Promise<ResolvedConfig> {
  const root = resolve(rootArg);
  const configFile = await firstExisting(root, CONFIG_FILES);
  // cache-bust so that `dev` can reload the config
  const mod: unknown =
    configFile === undefined ? {} : await import(`${configFile}?t=${Date.now()}`);
  const fromFile = toUserConfig(isRecord(mod) && 'default' in mod ? mod['default'] : mod);
  const user: UserConfig = { ...fromFile, ...stripUndefined(overrides) };
  if (user.logLevel !== undefined) setLogLevel(user.logLevel, 'config');

  const abs = (p: string) => (isAbsolute(p) ? p : join(root, p));
  const preview =
    user.preview === undefined ? await firstExisting(root, PREVIEW_FILES) : abs(user.preview);
  const manager =
    user.manager === undefined ? await firstExisting(root, MANAGER_FILES) : abs(user.manager);
  const rendererName = user.renderer ?? (await detectRenderer(root));
  const rendererPath = resolveRenderer(rendererName, abs);
  const addons = await resolveAddons(
    root,
    [...(user.framework === undefined ? [] : [user.framework]), ...(user.addons ?? [])].filter(
      (a) => test !== true || !(user.build?.test?.disabledAddons ?? []).includes(addonName(a)),
    ),
    user.features ?? {},
    user.managerMode ?? 'light',
  );
  const staticDirs = await resolveStaticDirs(user.staticDirs, root);
  const storySpecs = (user.stories ?? DEFAULT_STORIES).map((entry) => toTitleSpec(entry));
  const docsOptions = Array.isArray(user.docs) ? {} : (user.docs ?? {});
  const docs = Array.isArray(user.docs) ? user.docs : DEFAULT_DOCS;

  return {
    root,
    configFile,
    stories: storySpecs.map((s) => s.glob),
    docs,
    titleSpecs: [...storySpecs, ...docs.map((d) => toTitleSpec(d))],
    renderer: rendererName,
    rendererPath,
    plugins: await bunfigPlugins(root),
    preview,
    manager,
    staticDirs,
    outDir: abs(user.outDir ?? 'catalog-static'),
    title: user.title ?? 'Soroe',
    port: user.port ?? 6006,
    previewHead: resolveHtml(user.previewHead),
    previewBody: resolveHtml(user.previewBody),
    managerHead: resolveHtml(user.managerHead),
    docsDefaultName: docsOptions.defaultName ?? 'Docs',
    docsMode: docsMode ?? docsOptions.docsMode === true,
    testBuild: test === true ? testBuild(user.build?.test) : undefined,
    define: { ...envDefines(root, user.env), ...user.define },
    storySort: user.storySort,
    mocks: await resolveMocks(root, user.mocks ?? [], preview),
    // The Accessibility panel and the vision filter come with @soroe/addon-a11y
    features: addons.some((a) => a.id === A11Y_ADDON)
      ? (user.features ?? {})
      : { ...user.features, a11y: false },
    tags: user.tags ?? {},
    docgen:
      user.typescript?.reactDocgen !== false &&
      !(test === true && (user.build?.test?.disableDocgen ?? true)),
    managerMode: user.managerMode ?? 'light',
    addons,
    indexers: [
      ...addons.flatMap((a) => (a.indexers === undefined ? [] : [a.indexers])),
      ...[toIndexerHook(user.experimental_indexers)].filter((h) => h !== undefined),
    ],
    refs: toRefs(user.refs),
    coverage: coverageOptions(user.addons ?? []),
    visual: toVisualSettings(user.visual),
    visualDir: abs(user.visual?.dir ?? '__visual__'),
    visualReportDir: abs(user.visual?.reportDir ?? 'catalog-visual-report'),
    cacheDir: join(root, 'node_modules', '.cache', 'soroe'),
    logLevel: user.logLevel,
  };
}

function testBuild(o: TestBuildOptions | undefined): ResolvedConfig['testBuild'] {
  return {
    disableMDXEntries: o?.disableMDXEntries ?? true,
    disableAutoDocs: o?.disableAutoDocs ?? true,
  };
}

const addonName = (a: AddonEntry): string => (typeof a === 'string' ? a : a.name);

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

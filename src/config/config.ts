import { isAbsolute, join, resolve } from 'node:path';

import { coverageOptions, type CoverageFilter } from '../coverage/report';
import type { StorySort } from '../csf/storySort';
import { isBuiltinRenderer, resolveRenderer } from '../frameworks/rendererPaths';
import { isRecord, stringArray } from '../guards';
import { toIndexerHook, type IndexerHook } from '../indexer/customIndexer';
import { storySpecsOf, type TitleSpec, toTitleSpec } from '../indexer/storiesSpec';
import { setLogLevel, type LogLevel } from '../log';
import { resolveMocks, type MockEntry } from '../mocking/modules';
import type {
  AddonEntry,
  Features,
  TagsOptions,
  TestBuildOptions,
  UserConfig,
} from '../options/define';
import {
  addonEntries,
  builderConfigPath,
  customElementsManifest,
  frameworkRenderer,
  isTanstack,
  namedFramework,
  strictMode,
} from '../options/frameworkOptions';
import { toCompareRef, toRefConfigs, toRefs, type Ref } from '../options/refs';
import { mcpEndpoint } from '../tools/mcpHttp';
import { toVisualSettings, type VisualSettings } from '../visual/visualSettings';
import { findViteConfig, type ViteProject } from '../vite';
import { A11Y_ADDON, resolveAddons, type ResolvedAddon } from './addonResolve';
import { autoRefs } from './autoRefs';
import { detectRenderer } from './detectRenderer';
import { defaultStaticDirs, resolveStaticDirs, type StaticDir } from './staticDirs';
import { envDefines, resolveHtml, toUserConfig } from './userConfig';

export type ResolvedConfig = {
  root: string;
  configFile?: string | undefined;
  /** Absolute `--config-dir`, when the config is not in `root` itself. */
  configDir?: string | undefined;
  preview?: string | undefined;
  /** Manager UI file (`addons.setConfig`), like `.storybook/manager.ts`. */
  manager?: string | undefined;
  staticDirs: StaticDir[];
  /** No `staticDirs` in the config: a Vite config may name another folder than `public/`. */
  defaultStaticDirs?: boolean | undefined;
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
  /** `--preview-only`: no manager UI, only `iframe.html`. */
  previewOnly: boolean;
  /** Storybook's `framework.options.strictMode` (React). */
  strictMode: boolean;
  /** The TanStack framework (`tanstackReact()`, or `framework: '@storybook/tanstack-react'`). */
  tanstack?: boolean | undefined;
  /** Storybook's `framework.options.customElementsManifest` (web components), from the root. */
  customElementsManifest: string | undefined;
  /** Storybook's `security.insecureRemoteIframeEmbed` and `core` options (dev server). */
  insecureRemoteIframeEmbed: boolean;
  crossOriginIsolated: boolean;
  allowedHosts: readonly string[] | true;
  /** Absolute path to the renderer module. */
  rendererPath: string;
  /**
   * Bundler plugins (absolute paths or package specifiers) listed under
   * `[serve.static] plugins` in the project's bunfig.toml. Bun's dev server reads
   * them from there itself; `build` passes them to `Bun.build`.
   */
  plugins: string[];
  /** The project's `vite.config.*`, and Storybook's `viteFinal`; read by `withVite` (src/vite). */
  viteConfig?: string | undefined;
  viteFinal?: UserConfig['viteFinal'];
  /** What they say, once `withVite` has read them. */
  vite?: ViteProject | undefined;
  /** Working directory for generated files. */
  cacheDir: string;
  stories: string[];
  docs: string[];
  renderer: string;
  outDir: string;
  title: string;
  port: number;
  /** The `stories` and `docs` entries, for auto-titles (src/indexer/storiesSpec.ts). */
  titleSpecs: TitleSpec[];
  storySorts: readonly StorySort[];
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
  compare: Ref | undefined; // the title is empty when the config has none
  /** The dev server's MCP endpoint: `/mcp`, or `@storybook/addon-mcp`'s `options.endpoint`. */
  mcpEndpoint: string;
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

async function firstExisting(root: string, names: string[]): Promise<string | undefined> {
  const found = await Promise.all(
    names.map(async (n) => ((await Bun.file(join(root, n)).exists()) ? n : undefined)),
  );
  const name = found.find((n) => n !== undefined);
  return name === undefined ? undefined : join(root, name);
}

/** File names in a `--config-dir`, as in Storybook's `.storybook`. */
const inDir = (name: string): string[] => ['ts', 'tsx', 'js', 'mjs'].map((e) => `${name}.${e}`);

/** Command-line settings on top of the config. */
export type ConfigOverrides = Partial<UserConfig> & {
  docsMode?: boolean | undefined;
  test?: boolean | undefined;
  previewOnly?: boolean | undefined;
  /**
   * `--config-dir`: the folder with `soroe.config.*`, `preview.*` and `manager.*`, like Storybook's
   * `.storybook` (relative to the root). Paths in the config still start at the root.
   */
  configDir?: string | undefined;
};

export async function loadConfig(
  rootArg = process.cwd(),
  { docsMode, test, previewOnly, configDir, ...overrides }: ConfigOverrides = {},
): Promise<ResolvedConfig> {
  const root = resolve(rootArg);
  const inRoot = configDir === undefined || resolve(root, configDir) === root;
  const dir = inRoot ? root : resolve(root, configDir);
  const configFile = await firstExisting(dir, CONFIG_FILES);
  if (!inRoot && configFile === undefined)
    throw new Error(`No soroe.config.ts (or .tsx, .js, .mjs) in ${dir} (--config-dir)`);
  // cache-bust so that `dev` can reload the config
  const mod: unknown =
    configFile === undefined ? {} : await import(`${configFile}?t=${Date.now()}`);
  const fromFile = toUserConfig(isRecord(mod) && 'default' in mod ? mod['default'] : mod);
  const user = namedFramework({ ...fromFile, ...stripUndefined(overrides) });
  if (user.logLevel !== undefined) setLogLevel(user.logLevel, 'config');

  const abs = (p: string) => (isAbsolute(p) ? p : join(root, p));
  const preview =
    user.preview === undefined
      ? await firstExisting(dir, inRoot ? PREVIEW_FILES : inDir('preview'))
      : abs(user.preview);
  const manager =
    user.manager === undefined
      ? await firstExisting(dir, inRoot ? MANAGER_FILES : inDir('manager'))
      : abs(user.manager);
  const fromFramework = frameworkRenderer(user.framework, isBuiltinRenderer);
  const rendererName = user.renderer ?? fromFramework ?? (await detectRenderer(root));
  const rendererPath = resolveRenderer(rendererName, abs);
  const addons = await resolveAddons(
    root,
    addonEntries(user, fromFramework, rendererName, root).filter(
      (a) => test !== true || !(user.build?.test?.disabledAddons ?? []).includes(addonName(a)),
    ),
    user.features ?? {},
    user.managerMode ?? 'light',
  );
  let staticEntries = user.staticDirs ?? (await defaultStaticDirs(root));
  // One after another: each preset gets the list the one before it returned
  for (const { staticDirs: hook } of addons)
    if (hook !== undefined) staticEntries = await hook(staticEntries, join(root, '.soroe'));
  const staticDirs = await resolveStaticDirs(staticEntries, root);
  const storySpecs = await storySpecsOf(user.stories, addons);
  const docsOptions = Array.isArray(user.docs) ? {} : (user.docs ?? {});
  const docs = Array.isArray(user.docs) ? user.docs : DEFAULT_DOCS;

  return {
    root,
    configFile,
    configDir: inRoot ? undefined : dir,
    stories: storySpecs.map((s) => s.glob),
    docs,
    titleSpecs: [...storySpecs, ...docs.map((d) => toTitleSpec(d))],
    renderer: rendererName,
    rendererPath,
    plugins: await bunfigPlugins(root),
    preview,
    manager,
    staticDirs,
    defaultStaticDirs: user.staticDirs === undefined,
    viteConfig: findViteConfig(root, user.viteConfigPath ?? builderConfigPath(user.framework)),
    viteFinal: user.viteFinal,
    outDir: abs(user.outDir ?? 'catalog-static'),
    title: user.title ?? 'Soroe',
    port: user.port ?? 6006,
    previewHead: resolveHtml(user.previewHead),
    previewBody: resolveHtml(user.previewBody),
    managerHead: resolveHtml(user.managerHead),
    docsDefaultName: docsOptions.defaultName ?? 'Docs',
    docsMode: docsMode ?? docsOptions.docsMode === true,
    testBuild: test === true ? testBuild(user.build?.test) : undefined,
    previewOnly: previewOnly === true,
    strictMode: strictMode(user.framework),
    tanstack: isTanstack(user.framework),
    customElementsManifest: customElementsManifest(user.framework),
    insecureRemoteIframeEmbed: user.security?.insecureRemoteIframeEmbed === true,
    allowedHosts: user.core?.allowedHosts ?? [],
    crossOriginIsolated: user.core?.crossOriginIsolated === true,
    define: { ...envDefines(root, user.env), ...user.define },
    storySorts: Array.isArray(user.storySorts) ? user.storySorts : [],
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
    // As in Storybook, a catalog built for tests composes nothing
    refs: test === true ? [] : toRefs({ ...toRefConfigs(await autoRefs(dir)), ...user.refs }),
    compare: test === true ? undefined : toCompareRef(user.compare),
    mcpEndpoint: mcpEndpoint(user.addons ?? []),
    coverage: coverageOptions(user.addons ?? []),
    visual: toVisualSettings(user.visual),
    visualDir: abs(user.visual?.dir ?? '__visual__'),
    visualReportDir: abs(user.visual?.reportDir ?? 'catalog-visual-report'),
    // Each config folder has its own generated files, so that two catalogs of one project can run at once
    cacheDir: join(root, 'node_modules', '.cache', 'soroe', ...(inRoot ? [] : [hashOf(dir)])),
    logLevel: user.logLevel,
  };
}

const hashOf = (dir: string): string => `config-${Bun.hash(dir).toString(36)}`;

const testBuild = (o: TestBuildOptions | undefined): ResolvedConfig['testBuild'] => ({
  disableMDXEntries: o?.disableMDXEntries ?? true,
  disableAutoDocs: o?.disableAutoDocs ?? true,
});

const addonName = (a: AddonEntry): string => (typeof a === 'string' ? a : a.name);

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

import { basename, isAbsolute, join, resolve } from 'node:path';

import { isBuiltinRenderer, resolveRenderer } from '../../compile/frameworks/rendererPaths';
import { toIndexerHook } from '../../compile/indexer/customIndexer';
import { storySpecsOf, toTitleSpec } from '../../compile/indexer/storiesSpec';
import { resolveMocks } from '../../compile/mocking/modules';
import { findViteConfig } from '../../compile/vite';
import { isRecord } from '../../shared/guards';
import { setLogLevel } from '../../shared/log';
import type { AddonEntry, TestBuildOptions, UserConfig } from '../../shared/options/define';
import {
  addonEntries,
  builderConfigPath,
  customElementsManifest,
  frameworkRenderer,
  isTanstack,
  namedFramework,
  strictMode,
} from '../../shared/options/frameworkOptions';
import { toCompareRefs, toRefConfigs, toRefs } from '../../shared/options/refs';
import { toShare } from '../../shared/options/share';
import { coverageOptions } from '../coverage/report';
import { mcpEndpoint } from '../request/mcpHttp';
import { toVisualSettings } from '../visual/visualModel';
import { A11Y_ADDON, resolveAddons } from './addonResolve';
import { autoRefs } from './autoRefs';
import { bunfigPlugins } from './bunfigPlugins';
import {
  CONFIG_FILES,
  firstExisting,
  importConfig,
  inDir,
  MANAGER_FILES,
  notesOf,
  PREVIEW_FILES,
} from './configFile';
import { detectRenderer } from './detectRenderer';
import type { ResolvedConfig } from './resolvedConfig';
import { defaultStaticDirs, resolveStaticDirs } from './staticDirs';
import { envDefines, resolveHtml, toUserConfig } from './userConfig';

const DEFAULT_DOCS = ['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}'];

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
  const mod = await importConfig(configFile);
  const { notes, noted } = notesOf(basename(configFile ?? 'soroe.config.ts'));
  const fromFile = noted(() =>
    toUserConfig(isRecord(mod) && 'default' in mod ? mod['default'] : mod),
  );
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
  // oxlint-disable-next-line no-restricted-syntax -- one after another: each preset gets the list the one before it returned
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
    favicon: user.favicon,
    previewHead: noted(() => resolveHtml('previewHead', user.previewHead)),
    previewBody: noted(() => resolveHtml('previewBody', user.previewBody)),
    managerHead: noted(() => resolveHtml('managerHead', user.managerHead)),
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
    define: { ...noted(() => envDefines(root, user.env)), ...user.define },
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
    refs:
      test === true
        ? []
        : toRefs({
            ...toRefConfigs(
              await autoRefs(dir, (note) => {
                notes.push(note);
              }),
            ),
            ...user.refs,
          }),
    compare: test === true ? [] : toCompareRefs(user.compare),
    share: test === true ? undefined : toShare(user.share),
    mcpEndpoint: mcpEndpoint(user.addons ?? []),
    coverage: coverageOptions(user.addons ?? []),
    visual: toVisualSettings(user.visual),
    visualDir: abs(user.visual?.dir ?? '__visual__'),
    visualReportDir: abs(user.visual?.reportDir ?? 'catalog-visual-report'),
    // Each config folder has its own generated files, so that two catalogs of one project can run at once
    cacheDir: join(root, 'node_modules', '.cache', 'soroe', ...(inRoot ? [] : [hashOf(dir)])),
    logLevel: user.logLevel,
    notes,
  };
}

const hashOf = (dir: string): string => `config-${Bun.hash(dir).toString(36)}`;

const testBuild = (o: TestBuildOptions | undefined): ResolvedConfig['testBuild'] => ({
  disableMDXEntries: o?.disableMDXEntries ?? true,
  disableAutoDocs: o?.disableAutoDocs ?? true,
});

const addonName = (a: AddonEntry): string => (typeof a === 'string' ? a : a.name);

function stripUndefined(o: Partial<UserConfig>): Partial<UserConfig> {
  const entries: [string, unknown][] = Object.entries(o);
  return Object.fromEntries(entries.filter(([, v]) => v !== undefined));
}

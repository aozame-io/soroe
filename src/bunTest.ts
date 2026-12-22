/**
 * Stories as `bun test` tests.
 *
 *   // stories.test.ts — one file runs every story of the catalog
 *   import { testAllStories } from '@soroe/soroe/bun-test';
 *   await testAllStories();
 *
 *   // or one stories file at a time
 *   import * as stories from './Button.stories';
 *   await testStories(stories);
 *
 * Renderer, preview file and story globs come from `soroe.config.*`, so the tests render
 * stories exactly like the catalog does. bun test has no DOM: register happy-dom first
 * (`@happy-dom/global-registrator` in a `[test] preload`).
 */
import { describe, test } from 'bun:test';
import { relative } from 'node:path';

import { addonPreviews } from './addonEntries';
import type { CsfModule } from './compose';
import { loadConfig, type ResolvedConfig } from './config';
import { isRecord } from './guards';
import { runtimeMockPlugin } from './mocking/modules';
import { composeProjectAnnotations } from './projectAnnotations';
import { titleFor } from './storiesSpec';
import { registerStoryTests, toPreview, type StoryTestOptions, type TagFilter } from './storyTest';

export type BunStoryTestOptions = {
  /** Folder with `soroe.config.*`. Default: the current directory. */
  cwd?: string | undefined;
  /** The folder with the config, as `--config-dir` (relative to `cwd`). */
  configDir?: string | undefined;
  /** Only story files whose path (relative to the root) contains this text. */
  filter?: string | undefined;
  tags?: TagFilter | undefined;
  /** Check accessibility for stories with `parameters.a11y.test: 'error'`. Default: true. */
  a11y?: boolean | undefined;
  /** Title for a module whose meta has none (`testStories` only). */
  title?: string | undefined;
};

type Project = { config: ResolvedConfig; renderer: unknown; preview: unknown };

const projects = new Map<string, Promise<Project>>();

/** An addon's preview module: its default export, or the module itself (named exports). */
function addonOf(mod: unknown): unknown {
  return isRecord(mod) && isRecord(mod['default']) ? mod['default'] : mod;
}

async function importProject(cwd: string, configDir?: string): Promise<Project> {
  const config = await loadConfig(cwd, { configDir });
  // Module mocks (`sb.mock` / `mocks`) swap imports at resolve time, so the plugin must be in place
  // before the preview and the stories (and through them the mocked modules) are imported.
  if (config.mocks.length > 0)
    await Bun.plugin(await runtimeMockPlugin(config.mocks, config.cacheDir));
  const renderer: unknown = await import(config.rendererPath);
  if (config.strictMode && isRecord(renderer) && typeof renderer['configure'] === 'function')
    Reflect.apply(renderer['configure'], renderer, [{ strictMode: true }]);
  const user: unknown = config.preview === undefined ? undefined : await import(config.preview);
  // Like the canvas, addon annotations come first (the preview wraps them). Their `setup` hooks are
  // for the catalog's canvas and are not run here.
  const addons = await Promise.all(
    addonPreviews(config).map(async (p) => addonOf(await import(p))),
  );
  const preview = composeProjectAnnotations([...addons, toPreview(user)]);
  return { config, renderer, preview };
}

/** Config, renderer and preview are loaded once per folder, however many files use them. */
function loadProject({ cwd, configDir }: BunStoryTestOptions): Promise<Project> {
  const root = cwd ?? process.cwd();
  const key = `${root}\0${configDir ?? ''}`;
  const cached = projects.get(key);
  if (cached !== undefined) return cached;
  const loading = importProject(root, configDir);
  projects.set(key, loading);
  return loading;
}

function assertDom(): void {
  if (typeof document !== 'undefined') return;
  throw new Error(
    '@soroe/soroe/bun-test needs a DOM. Add `preload = ["./happydom.ts"]` under [test] in bunfig.toml ' +
      'with `GlobalRegistrator.register()` from @happy-dom/global-registrator.',
  );
}

function asModule(value: unknown): CsfModule {
  if (!isRecord(value)) throw new TypeError('soroe: a stories file must be an ES module');
  return value;
}

function testOptions(project: Project, options: BunStoryTestOptions): StoryTestOptions {
  return {
    renderer: project.renderer,
    preview: project.preview,
    tags: options.tags,
    a11y: options.a11y,
  };
}

/** Registers one test per story of `mod` (`describe(title) › test(story)`). */
export async function testStories(mod: unknown, options: BunStoryTestOptions = {}): Promise<void> {
  assertDom();
  const project = await loadProject(options);
  registerStoryTests(asModule(mod), {
    ...testOptions(project, options),
    title: options.title,
    describe,
    test,
  });
}

/** Finds every stories file of the catalog (the config's `stories` globs) and tests all of them. */
export async function testAllStories(options: BunStoryTestOptions = {}): Promise<void> {
  assertDom();
  const project = await loadProject(options);
  const { root, stories, titleSpecs } = project.config;
  const found = await Promise.all(
    stories.map((pattern) =>
      Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root, absolute: true, onlyFiles: true })),
    ),
  );
  const files = [...new Set(found.flat())]
    .filter((f) => !f.includes('/node_modules/'))
    .filter((f) => options.filter === undefined || relative(root, f).includes(options.filter))
    .toSorted();
  const modules = await Promise.all(
    files.map(async (f): Promise<unknown> => {
      const mod: unknown = await import(f);
      return mod;
    }),
  );
  files.forEach((file, i) => {
    registerStoryTests(asModule(modules[i]), {
      ...testOptions(project, options),
      title: titleFor(relative(root, file), titleSpecs),
      describe,
      test,
    });
  });
}

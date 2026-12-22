/**
 * Vitest plugin: every story becomes a Vitest test (like Storybook's `@storybook/addon-vitest`).
 *
 *   // vitest.config.ts
 *   import { defineConfig } from 'vitest/config';
 *   import { soroeTest } from '@soroe/soroe/vitest';
 *
 *   export default defineConfig({
 *     plugins: [soroeTest()],
 *     test: { environment: 'happy-dom' }, // or browser mode
 *   });
 *
 * Run it with `bunx --bun vitest` (soroe ships TypeScript and reads its config with Bun).
 *
 * The plugin points `test.include` at the catalog's `stories` globs and appends a few lines to
 * each stories file that register one test per story. Renderer and preview file come from
 * `soroe.config.*`, so a story renders the same way as in the catalog.
 */
import { basename, join, relative, resolve } from 'node:path';

import { loadConfig, type ResolvedConfig } from './config';
import { isRecord } from './guards';
import { ownPath } from './ownPaths';
import { titleFor } from './storiesSpec';
import type { TagFilter } from './storyTest';

export type SoroeTestOptions = {
  /** Folder with `soroe.config.*`. Default: Vite's `root`, else the current directory. */
  cwd?: string | undefined;
  /** The folder with the config, as `--config-dir` (relative to `cwd`). */
  configDir?: string | undefined;
  /** Which stories become tests. A story with the `!test` tag never does. */
  tags?: TagFilter | undefined;
  /** Check accessibility for stories with `parameters.a11y.test: 'error'`. Default: true. */
  a11y?: boolean | undefined;
};

/** The subset of Vite's `Plugin` this plugin uses (vite is not a dependency of soroe). */
export type SoroeVitePlugin = {
  name: string;
  enforce: 'post';
  config: (user: unknown) => Promise<{ test: { include: string[] } }>;
  transform: (code: string, id: string) => { code: string; map: null } | undefined;
};

const RUNTIME = ownPath('#internal/storyTest');

const json = (v: string | object): string => JSON.stringify(v);
const noStoryFiles = (): boolean => false;

/** Stories files are matched by the config's globs, relative to the catalog root. */
function matcher(config: ResolvedConfig): (file: string) => boolean {
  const globs = config.stories.map((p) => new Bun.Glob(p));
  return (file) => {
    if (file.includes('/node_modules/')) return false;
    const rel = relative(config.root, file);
    return !rel.startsWith('..') && globs.some((g) => g.match(rel));
  };
}

/** Lines appended to a stories file. The module imports itself to read its own exports. */
export function storyTestFooter(
  file: string,
  config: Pick<ResolvedConfig, 'root' | 'rendererPath' | 'preview' | 'titleSpecs'> &
    Partial<Pick<ResolvedConfig, 'strictMode'>>,
  options: Pick<SoroeTestOptions, 'tags' | 'a11y'> = {},
): string {
  const settings = {
    title: titleFor(relative(config.root, file), config.titleSpecs),
    tags: options.tags,
    a11y: options.a11y,
  };
  return [
    '',
    '// ---- soroe: one Vitest test per story ----',
    `import { describe as __wcDescribe, test as __wcTest } from 'vitest';`,
    `import { registerStoryTests as __wcRegister } from ${json(RUNTIME)};`,
    `import * as __wcRenderer from ${json(config.rendererPath)};`,
    config.preview === undefined
      ? 'const __wcPreview = undefined;'
      : `import * as __wcPreview from ${json(config.preview)};`,
    ...(config.strictMode === true ? ['__wcRenderer.configure?.({ strictMode: true });'] : []),
    `import * as __wcSelf from ${json(`./${basename(file)}`)};`,
    `__wcRegister(__wcSelf, { ...${json(settings)}, renderer: __wcRenderer, preview: __wcPreview, describe: __wcDescribe, test: __wcTest });`,
    '',
  ].join('\n');
}

export function soroeTest(options: SoroeTestOptions = {}): SoroeVitePlugin {
  let config: ResolvedConfig | undefined;
  let isStoryFile: (file: string) => boolean = noStoryFiles;
  return {
    name: 'soroe:test',
    // After other plugins (JSX, TypeScript) so the footer is appended to plain JavaScript.
    enforce: 'post',
    async config(user) {
      const root = isRecord(user) && typeof user['root'] === 'string' ? user['root'] : undefined;
      const viteRoot = resolve(root ?? process.cwd());
      config = await loadConfig(options.cwd ?? viteRoot, { configDir: options.configDir });
      isStoryFile = matcher(config);
      const base = relative(viteRoot, config.root);
      return { test: { include: config.stories.map((p) => (base === '' ? p : join(base, p))) } };
    },
    transform(code, id) {
      const [file = id] = id.split('?');
      if (config === undefined || !isStoryFile(file)) return undefined;
      return { code: `${code}\n${storyTestFooter(file, config, options)}`, map: null };
    },
  };
}

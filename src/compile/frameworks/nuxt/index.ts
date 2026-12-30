/**
 * Config preset for Nuxt projects:
 *
 * ```ts
 * // soroe.config.ts
 * import { defineConfig } from '@soroe/soroe';
 * import { nuxt } from '@soroe/soroe/nuxt';
 *
 * export default defineConfig({ ...nuxt(), title: 'Acme' });
 * ```
 *
 * Pair it with the bundler plugin in bunfig.toml (`@soroe/soroe/nuxt/plugin`).
 */
import { relative, sep } from 'node:path';

import type { UserConfig } from '../../../shared/options/define';
import { ownPath } from '../../../shared/ownPaths';
import { hasNuxt, nuxtProject } from './project';

export type NuxtOptions = {
  /** Project root (default: the current directory). */
  root?: string | undefined;
  /** Modules of `nuxt.config` to leave out of the catalog (`@storybook-vue/nuxt`'s option). */
  disabledModules?: string[] | undefined;
};

export function nuxt(options: NuxtOptions = {}): UserConfig {
  const root = options.root ?? process.cwd();
  // `app/components/X.stories.ts` → `components/X` (Storybook's `{ directory, files }`)
  let stories: UserConfig['stories'] = [
    { directory: 'app', files: '**/*.stories.{ts,js}' },
    '{components,src}/**/*.stories.{ts,js}',
  ];
  let renderer = ownPath('#internal/compile/frameworks/nuxt/renderer');
  if (hasNuxt(root)) {
    const { srcDir } = nuxtProject(root, { disabledModules: options.disabledModules });
    const directory = relative(root, srcDir).replaceAll(sep, '/');
    renderer = ownPath('#internal/compile/frameworks/nuxt/app/renderer');
    if (directory !== '' && directory !== 'app' && !directory.startsWith('..'))
      stories = [{ directory, files: '**/*.stories.{ts,js}' }];
  }
  return {
    renderer,
    framework: ownPath('#internal/compile/frameworks/nuxt/preset'),
    stories,
    docs: ['{app,components,src,docs}/**/*.mdx', 'docs/**/*.md'],
  };
}

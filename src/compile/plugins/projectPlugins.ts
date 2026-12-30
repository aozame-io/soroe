import type { BunPlugin } from 'bun';

import { COMPAT_PLUGIN } from '../compat/plugin';
import { spyImportsPlugin } from '../mocking/spyImports';
import { loadPlugins } from './load';

/**
 * The project's plugins for a build, behind the one that keeps the test libraries away from stories
 * that only use spies: the compat plugin would answer `storybook/test` with all of it.
 */
export async function projectPlugins(specs: string[]): Promise<BunPlugin[]> {
  const plugins = await loadPlugins(specs);
  return [spyImportsPlugin(plugins.some(({ name }) => name === COMPAT_PLUGIN)), ...plugins];
}

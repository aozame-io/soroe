/**
 * Soroe's own plugins for the frameworks whose Vite plugins are left out (they take over the whole
 * build): what a component needs from them is done here, by plugins that run among the project's.
 */
import type { ResolvedConfig } from '../../server/config/resolvedConfig';
import { warnOldPackage } from '../bundler/oldPackage';
import type { Plugin } from './filter';

export const isReactRouter = (name: string): boolean => /^react-router(?::|$)/u.test(name);

/** The plugins for the project at `root`, whose Vite config has plugins with these `names`. */
export async function frameworkPlugins(
  names: readonly string[],
  config: ResolvedConfig,
  root: string,
  vite: Record<string, unknown>,
): Promise<Plugin[]> {
  const plugins: Plugin[] = [];
  if (names.some((name) => isReactRouter(name))) {
    const { reactRouterPlugin } = await import('../frameworks/reactRouter/vitePlugin');
    plugins.push(reactRouterPlugin(root, vite));
  }
  if (config.tanstack === true) {
    const { tanstackPlugins } = await import('../frameworks/tanstack/vitePlugins');
    warnOldPackage('@tanstack/react-start', root);
    plugins.push(...tanstackPlugins(vite));
  }
  return plugins;
}

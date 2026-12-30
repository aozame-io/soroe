/** The project a bundler plugin works for. */
import type { PluginBuilder } from 'bun';

import { isRecord } from '../../shared/guards';
import { decodeStories, STORIES_ENV } from './devBunfig';

/**
 * `Bun.build` passes the project root (soroe sets it). Bun's dev server passes the folder of
 * the bunfig it read, which for `soroe dev` is the generated one in the cache folder: there
 * the project comes with the dev plugins' settings (devBunfig.ts).
 */
export function pluginRoot(build: PluginBuilder): string {
  if (process.env[STORIES_ENV] !== undefined) return decodeStories(process.env[STORIES_ENV]).root;
  const config: unknown = build.config;
  const root = isRecord(config) ? config['root'] : undefined;
  return typeof root === 'string' && root !== '' ? root : process.cwd();
}

/** Only `Bun.build` has entry points in its config; the dev server's plugins get none. */
export const isDevServer = (build: PluginBuilder): boolean => {
  const config: unknown = build.config; // undefined in a runtime plugin (`Bun.plugin`)
  return isRecord(config) && !('entrypoints' in config);
};

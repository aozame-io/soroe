/** The project a bundler plugin works for. */
import type { PluginBuilder } from 'bun';

import { decodeStories, STORIES_ENV } from '../devBunfig';
import { isRecord } from '../guards';

/**
 * `Bun.build` passes the project root (web-catalog sets it). Bun's dev server passes the folder of
 * the bunfig it read, which for `web-catalog dev` is the generated one in the cache folder: there
 * the project comes with the dev plugins' settings (devBunfig.ts).
 */
export function pluginRoot(build: PluginBuilder): string {
  if (process.env[STORIES_ENV] !== undefined) return decodeStories(process.env[STORIES_ENV]).root;
  const config: unknown = build.config;
  const root = isRecord(config) ? config['root'] : undefined;
  return typeof root === 'string' && root !== '' ? root : process.cwd();
}

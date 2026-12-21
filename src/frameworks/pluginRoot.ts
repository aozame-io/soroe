/** The project a bundler plugin works for. */
import type { PluginBuilder } from 'bun';

import { isRecord } from '../guards';

/**
 * `Bun.build` passes the project root (web-catalog sets it); Bun's dev server passes the
 * directory it started in, which is the project too (it reads that directory's bunfig.toml).
 */
export function pluginRoot(build: PluginBuilder): string {
  const config: unknown = build.config;
  const root = isRecord(config) ? config['root'] : undefined;
  return typeof root === 'string' && root !== '' ? root : process.cwd();
}

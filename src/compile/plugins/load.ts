/** The bundler plugins a project names in its bunfig.toml (`[serve.static] plugins`). */
import type { BunPlugin } from 'bun';

import { isRecord } from '../../shared/guards';
import { BuildError } from '../bundler/buildError';

const isPlugin = (v: unknown): v is BunPlugin =>
  isRecord(v) && typeof v['name'] === 'string' && typeof v['setup'] === 'function';

/** Imports the bunfig.toml plugins; each module must default-export a `BunPlugin`. */
export function loadPlugins(specs: string[]): Promise<BunPlugin[]> {
  return Promise.all(
    specs.map(async (spec) => {
      const mod: unknown = await import(spec);
      const plugin = isRecord(mod) && 'default' in mod ? mod['default'] : mod;
      if (!isPlugin(plugin))
        throw new BuildError([`${spec}: a bundler plugin must default-export { name, setup }`]);
      return plugin;
    }),
  );
}

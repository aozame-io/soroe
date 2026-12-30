/**
 * `kit.alias` and `kit.files` of svelte.config.js, when it can be imported here. SvelteKit 3 keeps
 * its settings in vite.config, without aliases or a `lib` folder of its own (`#lib` is an import
 * map of package.json, which Bun reads), so its defaults are right.
 */
import { existsSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import { isRecord } from '../../../shared/guards';

export type KitConfig = {
  /** The folders of `kit.files`, absolute. */
  lib: string;
  src: string;
  assets: string;
  alias: Record<string, string>;
};

export function kitConfig(root: string): KitConfig {
  const fallback: KitConfig = {
    lib: join(root, 'src/lib'),
    src: join(root, 'src'),
    assets: join(root, 'static'),
    alias: {},
  };
  // oxlint-disable-next-line no-restricted-syntax -- the first config file there is decides, also when it cannot be read
  for (const name of ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.ts']) {
    const file = join(root, name);
    // oxlint-disable-next-line node/no-sync -- Bun の dev サーバーに渡すプラグインの setup / onResolve は同期で答える
    if (!existsSync(file)) continue;
    try {
      // Synchronous, because Bun's dev server needs the plugin's setup to be synchronous
      const mod: unknown = import.meta.require(file);
      const config = isRecord(mod) ? mod['default'] : undefined;
      const kit = isRecord(config) && isRecord(config['kit']) ? config['kit'] : {};
      const files = isRecord(kit['files']) ? kit['files'] : {};
      const folder = (key: 'lib' | 'src' | 'assets'): string => {
        const value = files[key];
        return typeof value === 'string' ? resolve(root, value) : fallback[key];
      };
      const alias = isRecord(kit['alias'])
        ? Object.fromEntries(
            // `'dir/*': 'path/*'` is SvelteKit's form of `'dir': 'path'`
            Object.entries(kit['alias']).flatMap(([k, v]) => {
              if (typeof v !== 'string') return [];
              const target = v.replace(/\/\*$/u, '');
              return [
                [k.replace(/\/\*$/u, ''), isAbsolute(target) ? target : resolve(root, target)],
              ];
            }),
          )
        : {};
      return { lib: folder('lib'), src: folder('src'), assets: folder('assets'), alias };
    } catch {
      // An adapter or preprocessor the catalog does not need may be missing: use the defaults
      return fallback;
    }
  }
  return fallback;
}

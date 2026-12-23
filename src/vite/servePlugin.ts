/** The Vite support as a plugin of the dev server, listed in the bunfig `soroe dev` generates (devBunfig.ts). */
import type { BunPlugin } from 'bun';

import { withVite } from '.';
import { VITE_ENV } from '../bundler/devBunfig';
import { loadConfig } from '../config/config';
import { isRecord, stringOr } from '../guards';
import { setupVite } from './plugin';

const plugin: BunPlugin = {
  name: 'soroe:vite',
  async setup(build) {
    const settings: unknown = JSON.parse(process.env[VITE_ENV] ?? '{}');
    const { root, configDir } = isRecord(settings) ? settings : {};
    const config = await loadConfig(stringOr(root), { configDir: stringOr(configDir) });
    const { vite } = await withVite(config, 'development');
    if (vite !== undefined) setupVite(build, vite, config);
  },
};

export default plugin;

/** The Vite support as a plugin of the dev server, listed in the bunfig `soroe dev` generates (devBunfig.ts). */
import type { BunPlugin } from 'bun';

import { withVite } from '.';
import { loadConfig } from '../../server/config/config';
import { VITE_ENV, viteSettings } from '../bundler/devBunfig';
import { setupVite } from './plugin';

const plugin: BunPlugin = {
  name: 'soroe:vite',
  async setup(build) {
    const { root, configDir } = viteSettings(process.env[VITE_ENV]);
    const config = await loadConfig(root, { configDir });
    const { vite } = await withVite(config, 'development');
    if (vite !== undefined) setupVite(build, vite, config);
  },
};

export default plugin;

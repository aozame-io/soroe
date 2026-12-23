import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    plugins: [soroeTest({ tags: { exclude: ['browser-only'] } })],
    test: { environment: 'happy-dom' },
  }),
);

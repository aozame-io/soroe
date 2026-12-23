import { soroeTest } from '@soroe/soroe/vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config';

export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    // happy-dom has no workers and no real CSS
    plugins: [soroeTest({ tags: { exclude: ['browser-only'] } })],
    test: { environment: 'happy-dom', css: true },
  }),
);

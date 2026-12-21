/**
 * bun test has no DOM. The examples' bunfig.toml preloads this file so that
 * `@soroe/soroe/bun-test` can render stories (happy-dom gives `document`, `window`...).
 */

import { GlobalRegistrator } from '@happy-dom/global-registrator';

// A page URL, so relative `fetch('/api/...')` works (and msw can answer it).
GlobalRegistrator.register({ url: 'http://localhost:6006/' });

await import('./mswNode');

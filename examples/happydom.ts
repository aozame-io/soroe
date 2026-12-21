/**
 * bun test has no DOM. The examples' bunfig.toml preloads this file so that
 * `web-catalog/bun-test` can render stories (happy-dom gives `document`, `window`...).
 */
import { GlobalRegistrator } from '@happy-dom/global-registrator';

GlobalRegistrator.register();

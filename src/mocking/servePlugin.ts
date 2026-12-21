/**
 * Bundler plugin for the dev server. Bun's full-stack dev server only takes plugins from
 * `bunfig.toml` (`[serve.static] plugins`), so `web-catalog dev` restarts itself with a generated
 * bunfig that points here and passes the resolved mock list in an environment variable.
 */
import { decodeMocks, mockPlugin, MOCKS_ENV } from './modules';

const { entries, cacheDir } = decodeMocks(process.env[MOCKS_ENV]);

export default mockPlugin(entries, cacheDir);

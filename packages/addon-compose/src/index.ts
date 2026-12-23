/**
 * `@soroe/addon-compose`: screens put together from the stories of the catalog.
 *
 *   // soroe.config.ts
 *   export default defineConfig({ addons: ['@soroe/addon-compose'] });
 *
 * Each `*.screen.json` file becomes a story. Its Compose panel adds, moves and changes the parts,
 * and saves the file.
 */
export type { ScreenFile, ScreenFileNode } from './file';
export type { LayoutName } from './layouts';

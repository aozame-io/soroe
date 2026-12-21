/**
 * Bun bundler plugin for Astro projects. In the browser bundle an `.astro` import becomes a
 * small stand-in (`{ id, name }`); the dev server or the static build renders the component
 * on the server with Astro's Container API and the preview shows the HTML.
 *
 * ```toml
 * # bunfig.toml of the Astro project
 * [serve.static]
 * plugins = ["web-catalog/astro/plugin"]
 * ```
 */
import { basename, relative } from 'node:path';

import type { BunPlugin } from 'bun';

import { setupSingleCopy } from '../singleCopy';
import { ASTRO_MARK } from './key';

/** The id the server uses to find the file again: its path from the directory web-catalog runs in. */
export function astroId(path: string): string {
  return relative(process.cwd(), path).replaceAll('\\', '/');
}

const astroPlugin: BunPlugin = {
  name: 'web-catalog:astro',
  setup(build) {
    setupSingleCopy(build);
    build.onLoad({ filter: /\.astro$/u }, async ({ path }) => {
      // The hash changes the module when the file changes, so the dev server hot-reloads the story
      const hash = Bun.hash(await Bun.file(path).text()).toString(36);
      const stub = { [ASTRO_MARK]: true, id: astroId(path), name: basename(path, '.astro'), hash };
      return { contents: `export default ${JSON.stringify(stub)};`, loader: 'js' };
    });
  },
};

export default astroPlugin;

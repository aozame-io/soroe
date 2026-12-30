/**
 * @soroe/addon-a11y loads axe-core as a file of its own (its axeFile.ts): the package's minified
 * file, which the page reads for its first accessibility check. The dev server would otherwise put
 * axe-core into the page's one script, and a build would parse and minify its 1.5 MB every time.
 */
import type { BunPlugin } from 'bun';

/** The module of the addon that loads axe, in node_modules or in this repository. */
const LOADER = /[\\/]addon-a11y[\\/]src[\\/]axe\.ts$/u;

const axeFilePlugin: BunPlugin = {
  name: 'soroe:axe-file',
  setup(build) {
    build.onLoad({ filter: LOADER }, () => ({
      contents: "export { loadAxe } from './axeFile';",
      loader: 'ts',
    }));
  },
};

export default axeFilePlugin;

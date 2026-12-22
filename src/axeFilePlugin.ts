/**
 * In the dev server, @soroe/addon-a11y loads axe-core as a file of its own (its axeFile.ts), so that
 * a page without accessibility checks does not read it. `soroe build` and `soroe test` split it off.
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

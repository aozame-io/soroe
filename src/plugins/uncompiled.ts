/**
 * The last word on `.vue` and `.svelte` files. The plugin that compiles them comes before this one
 * and answers first. When none is set up, Bun would bundle the file as an asset: the build passes
 * and the story fails on screen, with an error that says nothing about plugins. So fail here, and
 * say what to add.
 */
import type { BunPlugin } from 'bun';

const PLUGIN: Record<string, string> = {
  vue: '@soroe/soroe/plugins/vue',
  svelte: '@soroe/soroe/plugins/svelte',
};

/** What the reader is told for `path`. */
function uncompiledMessage(path: string): string {
  const kind = path.endsWith('.vue') ? 'vue' : 'svelte';
  return [
    `${path}: no plugin compiles .${kind} files.`,
    'Add this to the bunfig.toml in the project folder:',
    '',
    '[serve.static]',
    `plugins = ["${PLUGIN[kind]}"]`,
    '',
    'Nuxt and SvelteKit projects use the plugin of their preset instead.',
  ].join('\n');
}

const uncompiledPlugin: BunPlugin = {
  name: 'soroe:uncompiled',
  setup(build) {
    build.onLoad({ filter: /\.(?:vue|svelte)$/u }, ({ path }) => {
      throw new Error(uncompiledMessage(path));
    });
  },
};

export default uncompiledPlugin;

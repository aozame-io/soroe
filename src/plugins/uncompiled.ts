/**
 * The last word on `.vue`, `.svelte` and `.mdx` files. The plugin that compiles them comes before this one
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
  if (path.endsWith('.mdx')) {
    return [
      `${path}: no plugin compiles .mdx files.`,
      'A .mdx page of the catalog is compiled by @soroe/addon-mdx, but this one is imported by a',
      'component. In a Next.js project the plugin of the preset compiles it; in a project with',
      'a vite.config, its MDX plugin does. Elsewhere, add a Bun plugin for MDX to bunfig.toml.',
    ].join('\n');
  }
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
    build.onLoad({ filter: /\.(?:vue|svelte|mdx)$/u }, ({ path }) => {
      throw new Error(uncompiledMessage(path));
    });
  },
};

export default uncompiledPlugin;

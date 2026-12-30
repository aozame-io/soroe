/**
 * `.mdx` files that a module imports (`import Template from './Template.mdx'` in the preview, for
 * `parameters.docs.page`): compiled as the docs pages are, as Storybook's docs addon compiles every
 * `.mdx` file. Bun has no loader for them, so without this the import is the address of the file.
 *
 * It answers after the project's plugins: one that compiles `.mdx` itself (Next.js with @next/mdx,
 * where a component draws the page with React) keeps the file.
 */
import type { BunPlugin } from 'bun';

import { compileMdx, mdxAddon } from './mdx';

type Config = Parameters<typeof compileMdx>[1];

/** `file` compiled: the code of its page, whose imports are absolute paths already. */
export async function importedMdx(file: string, config: Config): Promise<string | undefined> {
  // Without the MDX addon the file stays what it was: an asset, as for any unknown extension
  if (mdxAddon(config.addons) === undefined) return undefined;
  return Bun.file(await compileMdx(file, config)).text();
}

export function mdxImportPlugin(config: () => Config | Promise<Config>): BunPlugin {
  return {
    name: 'soroe:mdx-imports',
    setup(build) {
      build.onLoad({ filter: /\.mdx$/u }, async ({ path }) => {
        const contents = await importedMdx(path, await config());
        return contents === undefined ? undefined : { contents, loader: 'js' };
      });
    },
  };
}

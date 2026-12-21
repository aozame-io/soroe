// The project's Vite setup (vite.config.ts + viteFinal in .storybook/main.ts) as a Bun plugin:
// resolve.alias, and CSS through PostCSS with the same plugins; component CSS becomes a Lit
// `CSSResult` (vite-plugin-lit-css), the excluded globs stay global stylesheets.
import { resolve } from 'node:path';

import postcssToken from '@adobe/postcss-token';
import autoprefixer from 'autoprefixer';
import type { BunPlugin } from 'bun';
import postcss from 'postcss';
import postcssPresetEnv from 'postcss-preset-env';

const here = import.meta.dir;
const ALIASES: [RegExp, string][] = [
  [/^@swc-test-helpers\/dom$/, resolve(here, '../../../test/helpers/dom/index.ts')],
  [/^@swc-test-helpers\/playwright$/, resolve(here, '../../../test/helpers/playwright/index.ts')],
  [/^@adobe\/spectrum-wc-core(?=\/|$)/, resolve(here, '../core')],
  [/^@adobe\/spectrum-wc-icons(?=\/|$)/, resolve(here, '../icons/src')],
  [/^@adobe\/spectrum-wc\/components(?=\/|$)/, resolve(here, 'components')],
  [/^@adobe\/spectrum-wc\/patterns(?=\/|$)/, resolve(here, 'patterns')],
  [/^@adobe\/spectrum-wc\/registry(?=\/|$)/, resolve(here, 'registry')],
  [/^@adobe\/postcss-token(?=\/|$)/, resolve(here, '../tools/postcss-token')],
];
const processor = postcss([
  postcssToken({ prefix: 'swc' }),
  autoprefixer(),
  postcssPresetEnv({
    stage: 2,
    features: {
      'nesting-rules': false,
      'custom-properties': false,
      'light-dark-function': false,
      'logical-properties-and-values': false,
      'is-pseudo-class': false,
      'cascade-layers': false,
      'dir-pseudo-class': false,
    },
  }),
]);
const GLOBAL = [
  /\/swc\/stylesheets\/[^/]+\.css$/,
  /\/swc\/stylesheets\/global\//,
  /\/swc\/stylesheets\/typography\//,
  /\/\.storybook\//,
];

export default {
  name: 'swc-vite-config',
  setup(build) {
    // Module aliases: the tsconfig `paths` (Bun reads them natively). Resolving them in a plugin
    // would lose each file's tsconfig (experimentalDecorators) in Bun 1.5.
    // migration guide: Storybook's preview hooks come from soroe/preview-api
    // (the migration guide's import rewrite, for the project's own files)
    build.onResolve({ filter: /^storybook\/(preview-api|test|actions)$/ }, ({ path, importer }) =>
      importer.includes('/node_modules/')
        ? undefined
        : { path: Bun.resolveSync(path.replace(/^storybook\//, 'soroe/'), here) },
    );
    build.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      // Only the project's CSS, as the Vite plugin's include globs
      if (path.includes('/node_modules/') || !path.startsWith(resolve(here, '..')))
        return undefined;
      const { css } = await processor.process(await Bun.file(path).text(), { from: path });
      if (GLOBAL.some((re) => re.test(path))) return { contents: css, loader: 'css' };
      return {
        contents: `import { unsafeCSS } from 'lit';\nexport default unsafeCSS(${JSON.stringify(css)});\n`,
        loader: 'js',
      };
    });
  },
} satisfies BunPlugin;

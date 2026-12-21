import { DEPS } from './deps.ts';
import { withBaseUrl } from './engines.ts';

const satteri = (await import(`${DEPS}/node_modules/satteri/dist/index.js`)) as {
  mdxToJs: (s: string, o: object) => { code: string } | Promise<{ code: string }>;
};
export const compile = async (
  source: string,
  options: { jsxImportSource: string; baseUrl: string },
) =>
  withBaseUrl(
    (
      await satteri.mdxToJs(source, {
        jsxImportSource: options.jsxImportSource,
        // satteri turns GFM and frontmatter on by default; @mdx-js/mdx (and Storybook, without
        // remark-gfm in mdxPluginOptions) has neither.
        features: { gfm: false, frontmatter: false },
      })
    ).code,
    options.baseUrl,
  );

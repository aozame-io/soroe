import { DEPS } from './deps.ts';

const mdx = (await import(`${DEPS}/node_modules/@mdx-js/mdx/index.js`)) as {
  compile: (s: string, o: object) => Promise<unknown>;
};
export const compile = async (
  source: string,
  options: { jsxImportSource: string; baseUrl: string },
) => String(await mdx.compile(source, options));

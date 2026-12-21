import { fileURLToPath } from 'node:url';

import { DEPS, requireDep } from './deps.ts';
import { withBaseUrl } from './engines.ts';

const addon = requireDep(`${DEPS}/mdxjs-rs.node`) as {
  compile: (
    value: string,
    jsxImportSource: string,
    filepath: string,
    development: boolean,
  ) => string;
};
export const compile = async (
  source: string,
  options: { jsxImportSource: string; baseUrl: string },
) =>
  withBaseUrl(
    addon.compile(source, options.jsxImportSource, fileURLToPath(options.baseUrl), false),
    options.baseUrl,
  );

import { join } from 'node:path';

import { unstyled, unstyledEntry, type Framework } from '../build';

/** The page fixture with the compiled components of `dir`, as a script that sets `window.ui`. */
export async function bundlePage(framework: Framework, dir: string): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [join(import.meta.dir, `fixtures/${framework}.ts`)],
    define: { 'process.env.NODE_ENV': '"production"' },
    conditions: [framework],
    plugins: [
      unstyled,
      {
        name: 'compiled-components',
        setup(build) {
          build.onResolve({ filter: /\/jsx\/index$|^@soroe\/ui\/preact$/u }, () => ({
            path: unstyledEntry(dir, framework),
          }));
          // The compiled file is in a temp folder, without node_modules
          build.onResolve({ filter: /^(?:preact|react|hono)(?:\/|$)/u }, ({ path }) => ({
            path: Bun.resolveSync(path, import.meta.dir),
          }));
        },
      },
    ],
  });
  const [js] = outputs;
  if (js === undefined) throw new Error('nothing was built');
  return js.text();
}

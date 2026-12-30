// oxlint-disable node/no-sync -- 名前からファイルを探すのは 1 回きり
import { dirname, join } from 'node:path';

import type { BunPlugin } from 'bun';

/** The folder of a package, as a file in the folder `from` finds it. */
const folder = (name: string, from: string): string =>
  dirname(Bun.resolveSync(`${name}/package.json`, from));

type Manifest = { version: string; dependencies?: Record<string, string> };
const manifest = (dir: string): Promise<Manifest> => Bun.file(join(dir, 'package.json')).json();

/**
 * One copy of aria-query in vendor/testing.js. Testing Library pins 5.3.0 and jest-dom takes any
 * 5.x, so npm installs two: the roles of ARIA twice, 13 KB of gzip for every story with a play
 * function. Both get the pinned one, and the build stops if jest-dom no longer takes it.
 */
export const oneAriaQuery: BunPlugin = {
  name: 'one-aria-query',
  async setup(build) {
    const dom = folder('@testing-library/dom', process.cwd());
    const jestDom = folder('@testing-library/jest-dom', process.cwd());
    const [{ version }, { dependencies }] = await Promise.all([
      manifest(folder('aria-query', dom)),
      manifest(jestDom),
    ]);
    const wanted = dependencies?.['aria-query'] ?? '';
    if (!Bun.semver.satisfies(version, wanted))
      throw new Error(`aria-query ${version} (Testing Library) is not ${wanted} (jest-dom)`);
    const path = Bun.resolveSync('aria-query', dom);
    build.onResolve({ filter: /^aria-query$/u }, () => ({ path }));
  },
};

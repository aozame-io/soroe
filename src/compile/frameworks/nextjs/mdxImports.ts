/**
 * A `.mdx` file that a component imports, as a project with `@next/mdx` does. It is compiled by the
 * project's own `@mdx-js/mdx` (which `@mdx-js/loader` brings), into a React component that takes
 * its elements from the project's `mdx-components` file, as in Next.js. The remark and rehype
 * plugins given to `createMDX()` are not read: they are inside a function of `next.config`.
 *
 * A `.mdx` docs page of the catalog never comes here: the MDX addon compiles those to files first.
 */
import { join } from 'node:path';

import type { PluginBuilder } from 'bun';

import { isRecord } from '../../../shared/guards';
import { packageDir } from '../../bundler/singleCopy';

type Compile = (source: string, options: Record<string, unknown>) => Promise<unknown>;

/** Where the compiler is: in the project, or next to the package that needs it. */
const HOLDERS = ['@mdx-js/loader', '@next/mdx'];
const PROVIDERS = ['', 'src/'].flatMap((dir) =>
  ['tsx', 'ts', 'jsx', 'js'].map((ext) => `${dir}mdx-components.${ext}`),
);

const compilers = new Map<string, Promise<Compile | undefined>>();

/** `undefined` when the project has no MDX compiler. */
async function loadCompiler(root: string): Promise<Compile | undefined> {
  const froms = [root, ...HOLDERS.map((name) => packageDir(name, root))];
  const dir = froms
    .map((from) => (from === undefined ? undefined : packageDir('@mdx-js/mdx', from)))
    .find((found) => found !== undefined);
  if (dir === undefined) return undefined;
  const mod: unknown = await import(join(dir, 'index.js'));
  const compile = isRecord(mod) ? mod['compile'] : undefined;
  if (typeof compile !== 'function') throw new Error(`${dir} has no compile()`);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- @mdx-js/mdx の compile（プロジェクトの版なので型は持てない）
  return compile as Compile;
}

/** Looked for once per project; again after it was missing, in case it was installed since. */
async function compilerOf(root: string): Promise<Compile | undefined> {
  const compiler = compilers.get(root) ?? loadCompiler(root);
  compilers.set(root, compiler);
  const found = await compiler;
  if (found === undefined) compilers.delete(root);
  return found;
}

/** The project's `mdx-components` file, which Next.js reads the same way. */
async function mdxProvider(root: string): Promise<string | undefined> {
  const files = PROVIDERS.map((name) => join(root, name));
  const there = await Promise.all(files.map((file) => Bun.file(file).exists()));
  return files.find((_file, i) => there[i] === true);
}

export function setupMdxImports(build: PluginBuilder, root: string): void {
  build.onLoad({ filter: /\.mdx$/u }, async ({ path }) => {
    const compile = await compilerOf(root);
    // Without a compiler the file stays what it was before: an asset, as for any unknown extension
    if (compile === undefined) return undefined;
    const compiled = await compile(await Bun.file(path).text(), {
      jsxImportSource: 'react',
      providerImportSource: await mdxProvider(root),
    });
    return { contents: String(compiled), loader: 'js' };
  });
}

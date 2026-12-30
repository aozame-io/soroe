/**
 * Astro 7 compiles with `@astrojs/compiler-rs` and no longer installs `@astrojs/compiler`, which
 * Soroe reads `.astro` files with. A project that has only `astro` is told what to install.
 */
import { expect, test } from 'bun:test';

import { astroCompiler } from '../../../src/compile/frameworks/astro/compile';

test('the installed compiler is used as it is', async () => {
  const compiler = await astroCompiler(() => import('@astrojs/compiler'));
  expect(typeof compiler.transform).toBe('function');
});

test('without the package, the error says what to install', async () => {
  const missing = new Error("Cannot find package '@astrojs/compiler'");
  const failed = astroCompiler(() => Promise.reject(missing));
  await expect(failed).rejects.toThrow('bun add -d @astrojs/compiler');
  await expect(failed).rejects.toMatchObject({ cause: missing });
});

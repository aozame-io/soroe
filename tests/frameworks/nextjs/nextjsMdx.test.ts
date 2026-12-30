/** A `.mdx` file that a component imports (as with @next/mdx) becomes a React component. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import nextPlugin from '../../../src/compile/frameworks/nextjs/plugin';

const repo = resolve(import.meta.dir, '../../..');
let dir = '';

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-next-mdx-'));
  await Bun.write(join(dir, 'guide.mdx'), '# Guide\n\nSome *text*.\n');
  await Bun.write(
    join(dir, 'page.tsx'),
    "import Guide from './guide.mdx';\nexport const page = () => <Guide />;\n",
  );
  await Bun.write(
    join(dir, 'mdx-components.tsx'),
    'export const useMDXComponents = (c: object) => ({ ...c, h1: "h3" });\n',
  );
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const build = (plugins: Bun.BunPlugin[]) =>
  Bun.build({
    entrypoints: [join(dir, 'page.tsx')],
    root: dir,
    plugins,
    external: ['react', 'react/*'],
    throw: false,
  });

test('should leave it as a file when the project has no MDX compiler', async () => {
  const built = await build([nextPlugin]);
  expect(built.success).toBe(true);
  expect(await built.outputs[0]?.text()).toContain('.mdx"');
});

test("should compile it with the project's @mdx-js/mdx and mdx-components", async () => {
  await mkdir(join(dir, 'node_modules/@mdx-js'), { recursive: true });
  await symlink(join(repo, 'node_modules/@mdx-js/mdx'), join(dir, 'node_modules/@mdx-js/mdx'));
  const built = await build([nextPlugin]);
  expect(built.logs.map(String)).toEqual([]);
  const code = await built.outputs[0]?.text();
  expect(code).toContain('"Guide"');
  expect(code).toContain('useMDXComponents');
  expect(code).not.toContain('guide.mdx"');
});

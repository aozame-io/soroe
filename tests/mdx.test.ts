import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../src/config';
import { buildIndex } from '../src/indexer';
import { analyzeMdx, compileMdx, loadCompiler } from '../src/mdx';

const root = join(import.meta.dir, '../examples/react');

test('reads <Meta> and the CSF imports without compiling', async () => {
  const file = join(root, 'src/components/Button.mdx');
  const info = await analyzeMdx(await Bun.file(file).text(), file, root);
  expect(info.attached).toBe('./src/components/Button.stories.tsx');
  expect(info.csfImports).toEqual(['./src/components/Button.stories.tsx']);

  const page = `import * as S from './Badge.stories';\n<Meta title="Guides/Intro" name="Overview" />`;
  const loose = await analyzeMdx(page, join(root, 'src/components/x.mdx'), root);
  expect(loose).toMatchObject({ title: 'Guides/Intro', name: 'Overview', attached: undefined });
});

test('attached MDX pages replace the generated docs page', async () => {
  const { index, errors, files } = await buildIndex(await loadConfig(root));
  expect(errors).toEqual([]);
  expect(index.entries['components-button--docs']?.importPath).toBe('./src/components/Button.mdx');
  expect(index.entries['components-button--docs']?.description).toContain('Buttons trigger');
  expect(index.entries['guides-status-badges--docs']?.storiesImports).toEqual([
    './src/components/Badge.stories.tsx',
  ]);
  expect(files.filter((f) => f.endsWith('.mdx'))).toHaveLength(2);
});

test('compiles to JS that imports the DOM JSX runtime by absolute path', async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'wc-mdx-'));
  try {
    const out = await compileMdx(join(root, 'docs/guide.mdx'), root, cacheDir);
    const code = await Bun.file(out).text();
    expect(code).toContain('/src/client/mdx/jsx-runtime');
    expect(code).toContain('/src/client/mdx/blocks.ts');
    expect(code).not.toContain('file://');
    expect(code).toContain('ステータスの見せ方');
  } finally {
    await rm(cacheDir, { recursive: true, force: true });
  }
});

const page = join(root, 'docs/guide.mdx');
const only =
  (name: string) =>
  async (spec: string): Promise<unknown> => {
    if (spec !== name) throw new Error(`no ${spec}`);
    return import(spec);
  };

test('uses satteri when installed, and falls back to @mdx-js/mdx', async () => {
  const source = await Bun.file(page).text();
  const outputs = await Promise.all(
    ['satteri', '@mdx-js/mdx'].map(async (name) => (await loadCompiler(only(name)))(source, page)),
  );
  for (const code of outputs) {
    expect(code).toContain(join(root, 'src/components/Badge.stories'));
    expect(code).toContain('/src/client/mdx/jsx-runtime');
    expect(code).not.toContain('file://');
    expect(code).toContain('ステータスの見せ方');
  }
});

test('says how to install a compiler when none can be loaded', async () => {
  const none = loadCompiler(async () => ({}));
  await expect(none).rejects.toThrow('bun add -d satteri');
  await expect(none).rejects.toThrow('satteri: no mdxToJs export; @mdx-js/mdx: no compile export');
  await expect(loadCompiler(only('none'))).rejects.toThrow('satteri: Error: no satteri');
});

test('satteri: relative imports resolved in the module head only, no GFM (like Storybook)', async () => {
  const compile = await loadCompiler(only('satteri'));
  const source = [
    "import { a } from './a';",
    "export { b } from '../b';",
    "import 'pkg/side.css';",
    '',
    '<pre>{`',
    "import z from './z'",
    '`}</pre>',
    '',
    '| x |',
    '|---|',
    '| 1 |',
  ].join('\n');
  const code = await compile(source, page);
  expect(code).toContain(`import { a } from ${JSON.stringify(join(root, 'docs/a'))}`);
  expect(code).toContain(`export { b } from ${JSON.stringify(join(root, 'b'))}`);
  expect(code).toContain('import "pkg/side.css"');
  expect(code).toContain("import z from './z'");
  expect(code).not.toContain('_components.table');
});

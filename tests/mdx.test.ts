import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../src/config';
import { buildIndex } from '../src/indexer';
import { analyzeMdx, compileMdx } from '../src/mdx';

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

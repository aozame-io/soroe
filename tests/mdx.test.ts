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
    ['satteri', '@mdx-js/mdx'].map(async (name) =>
      (await loadCompiler({}, only(name)))(source, page),
    ),
  );
  for (const code of outputs) {
    expect(code).toContain(join(root, 'src/components/Badge.stories'));
    expect(code).toContain('/src/client/mdx/jsx-runtime');
    expect(code).not.toContain('file://');
    expect(code).toContain('ステータスの見せ方');
  }
});

test('says how to install a compiler when none can be loaded', async () => {
  const none = loadCompiler({}, async () => ({}));
  await expect(none).rejects.toThrow('bun add -d satteri');
  await expect(none).rejects.toThrow('satteri: no mdxToJs export; @mdx-js/mdx: no compile export');
  await expect(loadCompiler({}, only('none'))).rejects.toThrow('satteri: Error: no satteri');
});

test('satteri: relative imports resolved in the module head only, no GFM (like Storybook)', async () => {
  const compile = await loadCompiler({}, only('satteri'));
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

/** A remark plugin (unified attacher) that upper-cases every text node. */
function shout() {
  const visit = (node: { type: string; value?: string; children?: unknown[] }): void => {
    if (node.type === 'text' && node.value !== undefined) node.value = node.value.toUpperCase();
    for (const child of node.children ?? []) visit(child as typeof node);
  };
  return visit;
}

test('mdxPluginOptions: compiled by @mdx-js/mdx with the plugins, even when satteri is installed', async () => {
  const seen: string[] = [];
  const load = async (spec: string): Promise<unknown> => {
    seen.push(spec);
    return import(spec);
  };
  const compile = await loadCompiler({ remarkPlugins: [shout] }, load);
  expect(seen).toEqual(['@mdx-js/mdx']);
  expect(await compile('# quiet words', page)).toContain('QUIET WORDS');
  await expect(loadCompiler({ remarkPlugins: [] }, only('satteri'))).rejects.toThrow(
    'mdxPluginOptions need @mdx-js/mdx',
  );
});

test('compileMdx recompiles a page when the compile options change', async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'wc-mdx-'));
  try {
    const plain = await Bun.file(await compileMdx(page, root, cacheDir)).text();
    expect(plain).toContain('ステータスの見せ方');
    const again = await compileMdx(page, root, cacheDir);
    expect(await Bun.file(again).text()).toBe(plain);
    const loud = await compileMdx(page, root, cacheDir, { remarkPlugins: [shout] });
    expect(plain).toContain('React のコンポーネント');
    expect(await Bun.file(loud).text()).toContain('REACT のコンポーネント');
  } finally {
    await rm(cacheDir, { recursive: true, force: true });
  }
});

test('reads mdxPluginOptions from the config like Storybook', async () => {
  // One folder per config: an imported config module can stay cached for its path.
  const dirs: string[] = [];
  const options = async (config: string): Promise<unknown> => {
    const dir = await mkdtemp(join(tmpdir(), 'wc-mdx-config-'));
    dirs.push(dir);
    await Bun.write(join(dir, 'web-catalog.config.ts'), `export default ${config};`);
    const loaded = await loadConfig(dir);
    return loaded.mdxCompileOptions;
  };
  try {
    expect(
      await options('{ mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [] } } }'),
    ).toEqual({ remarkPlugins: [] });
    expect(await options('{ mdxPluginOptions: 1 }')).toEqual({});
    expect(await options('{ mdxPluginOptions: { mdxCompileOptions: 1 } }')).toEqual({});
  } finally {
    await Promise.all(dirs.map(async (d) => rm(d, { recursive: true, force: true })));
  }
});

test('prose with "from" before inline code is left alone (only import statements are resolved)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wc-mdx-from-'));
  try {
    const file = join(dir, 'page.mdx');
    await Bun.write(file, '# Migrate\n\nMigrating from `<old-button>`? Import `"x"` from `"y"`.\n');
    // @mdx-js/mdx (what `mdxPluginOptions` uses) keeps the text and the code in one expression
    const out = await compileMdx(file, dir, join(dir, '.cache'), { remarkPlugins: [] });
    const code = await Bun.file(out).text();
    expect(code).toContain('"Migrating from "');
    expect(code).toContain('"<old-button>"');
    expect(() => new Bun.Transpiler({ loader: 'jsx' }).transformSync(code)).not.toThrow();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('MDX pages matched by `stories` (as in Storybook) get prefixed titles and the tags of the project and the meta', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wc-mdx-stories-'));
  try {
    await Bun.write(
      join(dir, 'web-catalog.config.ts'),
      "export default { stories: [{ directory: 'components', titlePrefix: 'Components' }], preview: 'preview.ts' };\n",
    );
    await Bun.write(join(dir, 'preview.ts'), "export default { tags: ['!dev'] };\n");
    await Bun.write(
      join(dir, 'components/badge/badge.stories.ts'),
      "export default { title: 'Badge', tags: ['migrated'] };\nexport const Primary = {};\n",
    );
    await Bun.write(
      join(dir, 'components/badge/badge.mdx'),
      "import * as S from './badge.stories';\n\n<Meta of={S} />\n\n# Badge\n",
    );
    await Bun.write(join(dir, 'components/guide.mdx'), '<Meta title="Guide" />\n\n# Guide\n');
    const { index, errors } = await buildIndex(await loadConfig(dir));
    expect(errors).toEqual([]);
    expect(index.entries['components-badge--primary']?.title).toBe('Components/Badge');
    expect(index.entries['components-badge--docs']).toMatchObject({
      title: 'Components/Badge',
      tags: ['test', 'manifest', 'migrated', 'attached-mdx'],
    });
    expect(index.entries['components-guide--docs']).toMatchObject({
      title: 'Components/Guide',
      tags: ['test', 'manifest', 'unattached-mdx'],
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

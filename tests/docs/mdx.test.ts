import { expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { analyzeMdx, compileMdx, mdxAddon } from '../../src/compile/indexer/mdx';
import { MDX_ADDON } from '../../src/compile/indexer/mdxAddon';
import { resolveAddons, type ResolvedAddon } from '../../src/server/config/addonResolve';
import { loadConfig } from '../../src/server/config/config';
import { log } from '../../src/shared/log';

const root = join(import.meta.dir, '../../examples/react');
const page = join(root, 'docs/guide.mdx');

test('reads <Meta> and the CSF imports without compiling', async () => {
  const file = join(root, 'src/components/Button.mdx');
  const info = await analyzeMdx(await Bun.file(file).text(), file, root);
  expect(info.attached).toBe('./src/components/Button.stories.tsx');
  expect(info.csfImports).toEqual(['./src/components/Button.stories.tsx']);

  const loose = await analyzeMdx(
    `import * as S from './Badge.stories';\n<Meta title="Guides/Intro" name="Overview" />`,
    join(root, 'src/components/x.mdx'),
    root,
  );
  expect(loose).toMatchObject({ title: 'Guides/Intro', name: 'Overview', attached: undefined });
});

test('attached MDX pages replace the generated docs page', async () => {
  const config = await loadConfig(root);
  expect(mdxAddon(config.addons)?.id).toBe(MDX_ADDON);
  const { index, errors, files } = await buildIndex(config);
  expect(errors).toEqual([]);
  expect(index.entries['components-button--docs']?.importPath).toBe('./src/components/Button.mdx');
  expect(index.entries['components-button--docs']?.description).toContain('Buttons trigger');
  // Tags as in Storybook: project tags, the attached CSF file's meta tags, then attached-mdx.
  expect(index.entries['components-button--docs']?.tags).toEqual([
    'dev',
    'test',
    'manifest',
    'autodocs',
    'attached-mdx',
  ]);
  expect(index.entries['guides-status-badges--docs']?.tags).toEqual([
    'dev',
    'test',
    'manifest',
    'unattached-mdx',
  ]);
  expect(index.entries['guides-status-badges--docs']?.storiesImports).toEqual([
    './src/components/Badge.stories.tsx',
  ]);
  expect(files.filter((f) => f.endsWith('.mdx'))).toHaveLength(2);
});

test('without the MDX addon, .mdx pages are left out with one warning (like Storybook without its docs addon)', async () => {
  const config = await loadConfig(root);
  const bare = { ...config, addons: config.addons.filter((a) => a.id !== MDX_ADDON) };
  const warn = spyOn(log, 'warn').mockImplementation(() => undefined);
  try {
    const first = await buildIndex(bare);
    await buildIndex(bare);
    expect(first.errors).toEqual([]);
    expect(first.files.filter((f) => f.endsWith('.mdx'))).toEqual([]);
    expect(first.index.entries['components-button--docs']?.importPath).toBe(
      './src/components/Button.stories.tsx',
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain(`bun add -d ${MDX_ADDON}`);
  } finally {
    warn.mockRestore();
  }
  await expect(compileMdx(page, { ...bare, cacheDir: tmpdir() })).rejects.toThrow(
    'MDX pages need the MDX addon',
  );
});

test('compiles with the addon to JS that imports the DOM JSX runtime by absolute path', async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'soroe-mdx-'));
  try {
    const config = { ...(await loadConfig(root)), cacheDir };
    const out = await compileMdx(page, config);
    const code = await Bun.file(out).text();
    expect(code).toContain('/src/ui/mdx/jsx-runtime');
    expect(code).toContain('/src/ui/preview/mdx/blocks.ts');
    expect(code).toContain(join(root, 'src/components/Badge.stories'));
    expect(code).not.toContain('file://');
    expect(code).toContain('ステータスの見せ方');
    // Same source and addon: not compiled again
    expect(await compileMdx(page, config)).toBe(out);
  } finally {
    await rm(cacheDir, { recursive: true, force: true });
  }
});

test('an addon whose mdxCompiler() gives no function is reported by name', async () => {
  const broken: ResolvedAddon = {
    id: 'broken-mdx',
    managerEntries: [],
    previewAnnotations: [],
    mdxCompiler: async () => 'nope',
  };
  const cacheDir = await mkdtemp(join(tmpdir(), 'soroe-mdx-'));
  try {
    await expect(compileMdx(page, { root, cacheDir, addons: [broken] })).rejects.toThrow(
      'broken-mdx: mdxCompiler() returned no compiler',
    );
  } finally {
    await rm(cacheDir, { recursive: true, force: true });
  }
});

test("Storybook's '@storybook/addon-docs' (with its options) loads the MDX addon when installed", async () => {
  const found = await resolveAddons(
    root,
    [{ name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: {} } } }],
    {},
  );
  const docs = found.at(-1);
  expect(docs?.id).toBe(MDX_ADDON);
  expect(typeof (await docs?.mdxCompiler?.())).toBe('function');
});

test('prose with "from" before inline code is left alone (only import statements are resolved)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mdx-from-'));
  try {
    const file = join(dir, 'page.mdx');
    await Bun.write(file, '# Migrate\n\nMigrating from `<old-button>`? Import `"x"` from `"y"`.\n');
    // @mdx-js/mdx (what `mdxCompileOptions` select) keeps the text and the code in one expression
    const found = await resolveAddons(
      root,
      [{ name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: {} } } }],
      {},
    );
    const addons = found.slice(-1);
    const out = await compileMdx(file, { root: dir, cacheDir: join(dir, '.cache'), addons });
    const code = await Bun.file(out).text();
    expect(code).toContain('"Migrating from "');
    expect(code).toContain('"<old-button>"');
    expect(() => new Bun.Transpiler({ loader: 'jsx' }).transformSync(code)).not.toThrow();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('MDX pages matched by `stories` (as in Storybook) get prefixed titles and the tags of the project and the meta', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mdx-stories-'));
  try {
    await Bun.write(
      join(dir, 'soroe.config.ts'),
      "export default { stories: [{ directory: 'components', titlePrefix: 'Components' }], preview: 'preview.ts' };\n",
    );
    await Bun.write(join(dir, 'preview.ts'), "export default { tags: ['!dev'] };\n");
    await Bun.write(
      join(dir, 'components/badge/badge.stories.ts'),
      "/** Shows a status. */\nexport default { title: 'Badge', tags: ['migrated'] };\nexport const Primary = {};\n",
    );
    await Bun.write(
      join(dir, 'components/badge/badge.mdx'),
      "import * as S from './badge.stories';\n\n<Meta of={S} />\n\n# Badge\n",
    );
    await Bun.write(join(dir, 'components/guide.mdx'), '<Meta title="Guide" />\n\n# Guide\n');
    // The MDX addon as the React example has it (it only needs to be there to index)
    const { addons } = await loadConfig(root);
    const { index, errors } = await buildIndex({ ...(await loadConfig(dir)), addons });
    expect(errors).toEqual([]);
    expect(index.entries['components-badge--primary']?.title).toBe('Components/Badge');
    expect(index.entries['components-badge--docs']).toMatchObject({
      title: 'Components/Badge',
      tags: ['test', 'manifest', 'migrated', 'attached-mdx'],
      // No autodocs page here: the meta's JSDoc comes from the CSF file (for <Description />)
      description: '<p>Shows a status.</p>\n',
    });
    expect(index.entries['components-guide--docs']).toMatchObject({
      title: 'Components/Guide',
      tags: ['test', 'manifest', 'unattached-mdx'],
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("pages written for Storybook import its doc blocks modules: they get soroe's blocks", async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mdx-sbblocks-'));
  try {
    const file = join(dir, 'intro.mdx');
    await Bun.write(
      file,
      "import { Meta } from '@storybook/addon-docs/blocks';\nimport { Title } from '@storybook/blocks';\n\n<Meta title=\"Intro\" />\n\n<Title>Intro</Title>\n",
    );
    const { addons } = await loadConfig(root);
    const out = await compileMdx(file, { root: dir, cacheDir: join(dir, '.cache'), addons });
    const code = await Bun.file(out).text();
    expect(code).not.toContain('@storybook/');
    expect(code.match(/\/src\/ui\/preview\/mdx\/blocks\.ts/gu)?.length).toBeGreaterThanOrEqual(2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a page can import other pages: they are compiled too, also when only they changed', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-mdx-'));
  try {
    const config = { ...(await loadConfig(root)), root: dir, cacheDir: join(dir, '.cache') };
    const outer = join(dir, 'Page.mdx');
    await Bun.write(outer, `import Part from './parts/Part.mdx';\n\n# Page\n\n<Part />\n`);
    // importing each other must not run forever
    const part = join(dir, 'parts/Part.mdx');
    await Bun.write(part, `import Page from '../Page.mdx';\n\nFirst text {typeof Page}\n`);

    const target = await compileMdx(outer, config);
    const imported = /from "(?<path>[^"]*Part\.mdx\.js)"/u.exec(await Bun.file(target).text());
    const compiledPart = imported?.groups?.['path'] ?? '';
    expect(await Bun.file(compiledPart).text()).toContain('First text');
    expect(await Bun.file(compiledPart).text()).toContain(target);

    // a package that is not there is left for the bundler to report
    await Bun.write(part, `import { x } from 'no-such-package';\n\nSecond text {x}\n`);
    await compileMdx(outer, config);
    expect(await Bun.file(compiledPart).text()).toContain('Second text');
    expect(await Bun.file(compiledPart).text()).toContain('"no-such-package"');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('an MDX page that `stories` lists first comes first, though `docs` finds it too (as Storybook)', async () => {
  const config = await loadConfig(root);
  const { index } = await buildIndex({
    ...config,
    stories: ['docs/guide.mdx', ...config.stories],
    storySorts: [],
  });
  expect(Object.values(index.entries)[0]?.importPath).toBe('./docs/guide.mdx');
});

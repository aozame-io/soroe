import { expect, test } from 'bun:test';
import { join } from 'node:path';

import { createMdxCompiler } from '@soroe/addon-mdx';
import { mdxCompiler } from '@soroe/addon-mdx/preset';

const addonDir = join(import.meta.dir, '../../packages/addon-mdx');
const page = join(import.meta.dir, '../../examples/react/docs/guide.mdx');
const opts = { file: page, jsxImportSource: '/runtime' };

/** Loads only `name`, resolved from the addon's folder (where its dependencies are installed). */
const only =
  (name: string) =>
  async (spec: string): Promise<unknown> => {
    if (spec !== name) throw new Error(`no ${spec}`);
    return import(Bun.resolveSync(spec, addonDir));
  };

test('satteri by default, @mdx-js/mdx when satteri cannot be loaded: same page either way', async () => {
  const source = await Bun.file(page).text();
  const outputs = await Promise.all(
    [only('satteri'), only('@mdx-js/mdx'), undefined].map(async (load) =>
      (await createMdxCompiler({}, load))(source, opts),
    ),
  );
  outputs.forEach((code) => {
    expect(code).toContain(join(page, '../../src/components/Badge.stories'));
    expect(code).toContain('/runtime/jsx-runtime');
    expect(code).not.toContain('file://');
    expect(code).toContain('ステータスの見せ方');
  });
});

test('says what to install when no compiler loads', async () => {
  await expect(createMdxCompiler({}, async () => ({}))).rejects.toThrow(
    'satteri could not be loaded on this platform. Install @mdx-js/mdx',
  );
  await expect(createMdxCompiler({}, only('none'))).rejects.toThrow('satteri: Error: no satteri');
  await expect(createMdxCompiler({ remarkPlugins: [] }, only('satteri'))).rejects.toThrow(
    'mdxPluginOptions need @mdx-js/mdx',
  );
});

test('satteri: relative imports resolved in the module head only, no GFM (like Storybook)', async () => {
  const compile = await createMdxCompiler({}, only('satteri'));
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
  const code = await compile(source, opts);
  expect(code).toContain(`import { a } from ${JSON.stringify(join(page, '../a'))}`);
  expect(code).toContain(`export { b } from ${JSON.stringify(join(page, '../../b'))}`);
  expect(code).toContain('import "pkg/side.css"');
  expect(code).toContain("import z from './z'");
  expect(code).not.toContain('_components.table');
});

/** What remark-gfm's function looks like: named so, and it fills `micromarkExtensions`. */
function remarkGfm() {
  const micromarkExtensions: unknown[] = [];
  return { micromarkExtensions };
}

test.each([[remarkGfm], [[remarkGfm]]])(
  'remark-gfm alone stays with satteri, which has GFM built in (%#)',
  async (plugin) => {
    const compile = await createMdxCompiler({ remarkPlugins: [plugin] }, only('satteri'));
    const code = await compile('| x |\n|---|\n| ~~1~~ |', opts);
    expect(code).toContain('_components.table');
    expect(code).toContain('_components.del');
  },
);

const namesake = Object.defineProperty(() => undefined, 'name', { value: 'remarkGfm' });
test.each([
  ['remark-gfm with options', { remarkPlugins: [[remarkGfm, { singleTilde: false }]] }],
  ['another remark plugin beside it', { remarkPlugins: [remarkGfm, shout] }],
  ['a rehype plugin beside it', { remarkPlugins: [remarkGfm], rehypePlugins: [shout] }],
  ['a plugin that only has its name', { remarkPlugins: [namesake] }],
])('%s needs @mdx-js/mdx', async (_what, options) => {
  await expect(createMdxCompiler(options, only('satteri'))).rejects.toThrow(
    'mdxPluginOptions need @mdx-js/mdx',
  );
});

test.each(['satteri', '@mdx-js/mdx'])(
  "%s: a relative import with a query (Vite's ?raw) loses it",
  async (name) => {
    const compile = await createMdxCompiler({}, only(name));
    const code = await compile("import t from './a.md?raw';", opts);
    expect(code).toContain(join(page, '../a.md'));
    expect(code).not.toContain('?raw');
  },
);

/** A remark plugin (unified attacher) that upper-cases every text node. */
function shout() {
  const visit = (node: { type: string; value?: string; children?: unknown[] }): void => {
    if (node.type === 'text' && node.value !== undefined) node.value = node.value.toUpperCase();
    (node.children ?? []).forEach((child) => {
      visit(child as typeof node);
    });
  };
  return visit;
}

test('preset: Storybook options (mdxPluginOptions.mdxCompileOptions) go to @mdx-js/mdx', async () => {
  const loud = await mdxCompiler({
    mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [shout] } },
  });
  expect(await loud('# quiet words', opts)).toContain('QUIET WORDS');
  const plain = await mdxCompiler();
  expect(await plain('# quiet words', opts)).toContain('quiet words');
  const ignored = await mdxCompiler({ mdxPluginOptions: { mdxCompileOptions: 1 } } as never);
  expect(await ignored('# quiet words', opts)).toContain('quiet words');
});

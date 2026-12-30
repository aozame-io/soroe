/**
 * A project whose path has a space or a quote in it (`C:\Users\Taro Yamada`, `~/o'brien`): the
 * compiled MDX names Soroe's JSX runtime and the page's imports by their whole path, and a compiler
 * writes a name into the code as it is. The paths must still be strings of the code.
 */
import { expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createMdxCompiler } from '../../packages/addon-mdx/src/compiler';
import { compileMdx, ownJsx } from '../../src/compile/indexer/mdx';
import type { ResolvedAddon } from '../../src/server/config/addonResolve';

const imports = (code: string): string[] =>
  new Bun.Transpiler({ loader: 'js' }).scanImports(code).map((i) => i.path);

test('the compiler is given a plain name for the JSX runtime, and the result names the folder', async () => {
  let given = '';
  const addon: ResolvedAddon = {
    id: 'stand-in',
    managerEntries: [],
    previewAnnotations: [],
    // as satteri and @mdx-js/mdx do: the name goes into the code as it is
    mdxCompiler: async () => (_source: string, options: { jsxImportSource: string }) => {
      given = options.jsxImportSource;
      return `import { jsx as _jsx } from "${given}/jsx-runtime";\nexport default () => _jsx("p", {});\n`;
    },
  };
  const root = await mkdtemp(join(tmpdir(), 'soroe-mdx-odd-'));
  try {
    await Bun.write(join(root, 'page.mdx'), '# Hi\n');
    const out = await compileMdx(join(root, 'page.mdx'), {
      root,
      cacheDir: join(root, 'cache'),
      addons: [addon],
    });
    expect(given).toMatch(/^[\w-]+$/u);
    const [runtime = ''] = imports(await Bun.file(out).text());
    expect(runtime).toEndWith('/src/ui/mdx/jsx-runtime');
    expect(Bun.resolveSync(runtime, root)).toEndWith('jsx-runtime.ts');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('the name is replaced in either kind of quotes, and only as an import of the runtime', () => {
  const out = ownJsx(
    `import {jsx} from 'soroe-mdx-jsx/jsx-runtime';\nimport {jsxDEV} from "soroe-mdx-jsx/jsx-dev-runtime";\nconst text = "soroe-mdx-jsx";\n`,
  );
  expect(imports(out).map((p) => p.split('/').at(-1))).toEqual(['jsx-runtime', 'jsx-dev-runtime']);
  expect(out).toContain('const text = "soroe-mdx-jsx";');
});

test.each([
  ['satteri', {}],
  ['@mdx-js/mdx', { remarkPlugins: [] }],
])(
  '%s: imports of a page in a folder with a space and quotes stay strings',
  async (_name, options) => {
    const dir = join(await mkdtemp(join(tmpdir(), 'soroe-mdx-odd-')), `my app's "docs"`);
    try {
      await mkdir(dir, { recursive: true });
      const compile = await createMdxCompiler(options);
      const code = await compile(`import * as S from './Button.stories';\n\n# Hi\n`, {
        file: join(dir, 'page.mdx'),
        jsxImportSource: 'soroe-mdx-jsx',
      });
      expect(imports(code)).toContain(join(dir, 'Button.stories'));
    } finally {
      await rm(join(dir, '..'), { recursive: true, force: true });
    }
  },
);

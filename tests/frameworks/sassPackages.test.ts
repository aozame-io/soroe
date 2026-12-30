/** Sass files that name files of packages, as Angular projects do (src/compile/styles). */
import { afterAll, expect, test } from 'bun:test';
import { join } from 'node:path';

import { compileStyle } from '../../src/compile/styles/compile';
import { project, removeProjects } from '../support/styleProject';

afterAll(removeProjects);

test('url()s put together by Sass, and of packages with a tilde', async () => {
  const root = await project({
    'src/a.scss':
      "$fonts: '../fonts/';\n@import '../lib/styles/icons';\n.b { background: url('~kit/b.png?v=1') url('~nowhere/c.png') url('./gone.png') }",
    'lib/styles/_icons.scss':
      "$fonts: './' !default;\n.i { src: url($fonts + 'i.woff2#x') format('woff2') }",
    'lib/fonts/i.woff2': 'x',
    'node_modules/kit/package.json': '{ "name": "kit" }',
    'node_modules/kit/b.png': 'x',
  });
  const { css } = await compileStyle(join(root, 'src/a.scss'), root);
  expect(css).toContain('url("../lib/fonts/i.woff2#x")');
  expect(css).toContain('url("../node_modules/kit/b.png?v=1")');
  // left as written: Bun says that they are missing
  expect(css).toMatch(/url\(["']?~nowhere\/c\.png["']?\)/u);
  expect(css).toMatch(/url\(["']?\.\/gone\.png["']?\)/u);
});

test('Sass before 1.68, which does not say which file asks', async () => {
  const root = await project({
    'a.scss': "@use 'kit';",
    'node_modules/kit/index.scss': '.kit { top: 0 }',
    'node_modules/sass/package.json': JSON.stringify({ name: 'sass', main: 'index.js' }),
    'node_modules/sass/index.js': `exports.compileStringAsync = async (_source, { importer }) => {
      const url = importer.canonicalize('kit', { fromImport: false });
      return { css: (await importer.load(url)).contents, loadedUrls: [url] };
    };`,
  });
  const { css } = await compileStyle(join(root, 'a.scss'), root);
  expect(css).toBe('.kit { top: 0 }');
});

/**
 * Stylesheets that need more than Bun: Sass, the project's PostCSS config and CSS Modules on the
 * dev server (src/styles): finding files, compiling, and the PostCSS config.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { compileStyle, forgetPostcssConfig, preprocess } from '../src/styles/compile';
import { readStyle, styleBlockSource } from '../src/styles/languages';
import { findPostcssConfig, loadPostcssConfig } from '../src/styles/postcssConfig';
import { findCss, findLess, findSass, rebaseUrls } from '../src/styles/resolve';
import { setSassOptions } from '../src/styles/sass';
import { BRAND, outside, project, removeProjects } from './styleProject';

afterAll(removeProjects);

/** Without the PostCSS config that the example around the project may have. */
const compile = async (file: string, root: string): Promise<{ css: string; files: string[] }> =>
  preprocess(await readStyle(file), root);

describe('finding files', () => {
  let root = '';
  beforeAll(async () => {
    root = await project({
      'src/a.css': '',
      'src/_part.scss': '',
      'src/theme/index.scss': '',
      'src/old.import.scss': '',
      'src/old.scss': '',
      'node_modules/kit/package.json': JSON.stringify({
        name: 'kit',
        style: 'dist/kit.css',
        exports: { '.': { style: './dist/kit.css' }, './grid.css': './dist/grid.css' },
      }),
      'node_modules/kit/dist/kit.css': '',
      'node_modules/kit/dist/grid.css': '',
      'node_modules/@acme/plain/package.json': JSON.stringify({
        name: '@acme/plain',
        sass: 'main',
      }),
      'node_modules/@acme/plain/_main.scss': '',
      'node_modules/@acme/plain/util.scss': '',
    });
  });

  test('CSS imports: next to the file, then in a package', () => {
    const src = join(root, 'src');
    expect(findCss('./a.css', src)).toBe(join(src, 'a.css'));
    expect(findCss('a', src)).toBe(join(src, 'a.css'));
    expect(findCss(join(src, 'a.css'), '/')).toBe(join(src, 'a.css'));
    expect(findCss('./missing.css', src)).toBeUndefined();
    expect(findCss('kit', src)).toBe(join(root, 'node_modules/kit/dist/kit.css'));
    expect(findCss('kit/grid.css', src)).toBe(join(root, 'node_modules/kit/dist/grid.css'));
    expect(findCss('nowhere/x.css', src)).toBeUndefined();
  });

  test('Sass names: partials, index files, import-only files and packages', () => {
    const src = join(root, 'src');
    expect(findSass('part', src, false)).toBe(join(src, '_part.scss'));
    expect(findSass('./theme', src, false)).toBe(join(src, 'theme/index.scss'));
    expect(findSass('old', src, true)).toBe(join(src, 'old.import.scss'));
    expect(findSass('old', src, false)).toBe(join(src, 'old.scss'));
    expect(findSass('~@acme/plain/util', src, false)).toEndWith('@acme/plain/util.scss');
    expect(findSass('@acme/plain', src, false)).toEndWith('@acme/plain/_main.scss');
  });

  test('url()s follow their file', () => {
    expect(
      rebaseUrls('a{b:url(x.png) url("/p.png") url(\'data:a\') url(#i)}', '/p/a', '/p/b'),
    ).toBe('a{b:url("../a/x.png") url("/p.png") url(\'data:a\') url(#i)}');
    expect(rebaseUrls('a{b:url(x.png)}', '/p/a', '/p')).toBe('a{b:url("./a/x.png")}');
    expect(rebaseUrls('a{b:url(x.png)}', '/p', '/p')).toBe('a{b:url(x.png)}');
  });
});

describe('Sass', () => {
  test('partials, nested folders and url()s', async () => {
    const root = await project({
      'a.scss': "@use './theme/vars' as v;\n.a { color: v.$c; .b { margin: 0 } }",
      'theme/_vars.scss': "@use 'deep/size';\n$c: red;\n.v { background: url('./x.png') }",
      'theme/deep/_size.sass': '.s\n  width: 1px',
      'bad.scss': "@use './nope';",
    });
    const { css, files } = await compile(join(root, 'a.scss'), root);
    expect(css).toContain('.a .b');
    expect(css).toContain('color: red');
    expect(css).toContain('url("./theme/x.png")');
    expect(files.toSorted()).toEqual([
      join(root, 'theme/_vars.scss'),
      join(root, 'theme/deep/_size.sass'),
    ]);
    await expect(compile(join(root, 'bad.scss'), root)).rejects.toThrow('nope');
  });

  test("the project's options (Next.js's sassOptions)", async () => {
    const root = await project({
      'a.scss': "@use 'mixins';\n.a { color: $brand; }",
      'styles/_mixins.scss': '.m { top: 0 }',
    });
    const file = join(root, 'a.scss');
    setSassOptions(root, { includePaths: ['styles'], loadPaths: [], additionalData: 1 });
    await expect(compile(file, root)).rejects.toThrow('Undefined variable');
    setSassOptions(root, {
      includePaths: ['styles'],
      additionalData: (source: string) =>
        Promise.resolve(source.replace('.a', '$brand: navy;\n.a')),
    });
    const { css } = await compile(file, root);
    expect(css).toContain('color: navy');
    expect(css).toContain('.m');
    await Bun.write(file, '.a { color: $brand; }');
    setSassOptions(root, { prependData: '$brand: green;' });
    const prepended = await compile(file, root);
    expect(prepended.css).toContain('color: green');
  });

  test('without a compiler the message says what to install', async () => {
    const root = await outside();
    await Bun.write(join(root, 'a.scss'), '');
    await expect(compile(join(root, 'a.scss'), root)).rejects.toThrow('bun add -d sass');
  });
});

describe('Less', () => {
  test('imports from folders and packages, url()s and plugins', async () => {
    const root = await project({
      'a.less':
        "@import './theme/vars';\n@import '~kit/mixins';\n@import (reference) 'kit';\n@plugin './double';\n.a { color: @c; .b { .pad(); width: double(2px); &:extend(.ref); } }",
      'theme/vars.less': "@import 'deep/size';\n@c: red;\n.v { background: url(x.png) }",
      'theme/deep/size.less': '.s { background: url("y.png") }',
      'double.js':
        "functions.add('double', (n) => new tree.Dimension(n.value * 2, n.unit)); module.exports = {};",
      'node_modules/kit/package.json': JSON.stringify({ name: 'kit', less: 'main.less' }),
      'node_modules/kit/main.less': '.ref { top: 0 }',
      'node_modules/kit/mixins.less': '.pad() { padding: 3px }',
      'bad.less': '.a {\n  color: @nope;\n}',
      'lost.less': "@import './nowhere';",
    });
    const { css, files } = await compile(join(root, 'a.less'), root);
    expect(css).toContain('color: red');
    expect(css).toMatch(/\.a \.b \{\s*padding: 3px;\s*width: 4px;/u);
    expect(css).toMatch(/url\("?(?:\.\/)?theme\/x\.png"?\)/u);
    expect(css).toMatch(/url\("?(?:\.\/)?theme\/deep\/y\.png"?\)/u);
    expect(files).toContain(join(root, 'theme/vars.less'));
    expect(files).toContain(join(root, 'theme/deep/size.less'));
    expect(files).toContain(join(root, 'node_modules/kit/mixins.less'));
    await expect(compile(join(root, 'bad.less'), root)).rejects.toThrow(/bad\.less:2: .*@nope/u);
    await expect(compile(join(root, 'lost.less'), root)).rejects.toThrow('nowhere');
  });

  test('names stand for .less files, then .css', async () => {
    const root = await project({ 'a.less': '', 'b.css': '', 'c/index.less': '' });
    expect(findLess('a', root)).toBe(join(root, 'a.less'));
    expect(findLess('./b', root)).toBe(join(root, 'b.css'));
    expect(findLess('c', root)).toBe(join(root, 'c/index.less'));
    expect(findLess('./b.css', root)).toBe(join(root, 'b.css'));
    expect(findLess('./d', root)).toBeUndefined();
  });

  test('without a compiler the message says what to install', async () => {
    const root = await outside();
    await Bun.write(join(root, 'a.less'), '');
    await expect(compile(join(root, 'a.less'), root)).rejects.toThrow('bun add -d less');
  });
});

describe('Stylus', () => {
  test('imports from folders and packages', async () => {
    const root = await project({
      'a.styl': "@import './vars'\n@import 'kit/size'\n.a\n  color c\n  .b\n    width w",
      'vars.styl': 'c = red',
      'node_modules/kit/size.styl': 'w = 3px',
      'b.stylus': '.x\n  top 0',
      'bad.styl': "@import './nope'",
    });
    const { css, files } = await compile(join(root, 'a.styl'), root);
    expect(css).toMatch(/\.a \{\s*color: #f00;/u);
    expect(css).toMatch(/\.a \.b \{\s*width: 3px;/u);
    expect(files.toSorted()).toEqual([
      join(root, 'node_modules/kit/size.styl'),
      join(root, 'vars.styl'),
    ]);
    const other = await compile(join(root, 'b.stylus'), root);
    expect(other.css).toContain('top: 0');
    await expect(compile(join(root, 'bad.styl'), root)).rejects.toThrow('nope');
  });

  test('without a compiler the message says what to install', async () => {
    const root = await outside();
    await Bun.write(join(root, 'a.styl'), '');
    await expect(compile(join(root, 'a.styl'), root)).rejects.toThrow('bun add -d stylus');
  });
});

test("a component's style: languages, and indented ones indented as a whole", async () => {
  const root = await project({});
  const css = async (lang: string | undefined, source: string): Promise<string> => {
    const block = styleBlockSource(join(root, 'A.svelte'), source, lang);
    if (block === undefined) return 'unknown';
    const result = await preprocess(block, root);
    return result.css;
  };
  expect(await css('sass', '\n  .a\n    top: 0\n')).toContain('top: 0');
  expect(await css('stylus', '\n    .a\n\n      top 0\n    .b\n      left 0\n')).toMatch(
    /\.a \{[^}]*\}\s*\.b \{/u,
  );
  expect(await css('styl', '\n')).toBe('');
  expect(await css(undefined, '.a{top:0}')).toBe('.a{top:0}');
  expect(await css('postcss', '.a{top:0}')).toBe('.a{top:0}');
  expect(await css('sss', '')).toBe('unknown');
});

describe('PostCSS config', () => {
  test('is searched up to the workspace root, not above a project of its own', async () => {
    const root = await project({
      'package.json': '{ "workspaces": ["packages/*"] }',
      '.postcssrc.json': '{ "plugins": {} }',
      'packages/a/package.json': '{}',
      'packages/b/package.json': '{ "postcss": { "plugins": {} } }',
    });
    expect(findPostcssConfig(join(root, 'packages/a'))).toBe(join(root, '.postcssrc.json'));
    expect(findPostcssConfig(join(root, 'packages/b'))).toBe(join(root, 'packages/b/package.json'));
    const alone = await outside();
    expect(findPostcssConfig(alone)).toBeUndefined();
  });

  test('every form of `plugins`', async () => {
    const root = await project({
      'brand.cjs': BRAND,
      'a.css': '.a { color: brand }',
      '.postcssrc': 'plugins:\n  ./brand.cjs:\n    to: navy\n  ./off.cjs: false\n',
      'package.json': JSON.stringify({ postcss: { plugins: ['./brand.cjs'] } }),
      'list.config.mjs':
        "import brand from './brand.cjs';\nexport default (ctx) => ({ parser: false, plugins: [brand({ to: ctx.cwd ? 'pink' : 'x' }), ['./brand.cjs', false], false] });",
      'pairs.config.mjs':
        "export default { stringifier: 'postcss/lib/stringify', plugins: [['./brand.cjs', { to: 'gold' }]] };",
      'none.config.mjs': 'export default {};',
      'bad.config.mjs': "export default { plugins: ['./missing.cjs'] };",
    });
    const color = async (config: string): Promise<string> => {
      const { postcss, plugins, options } = await loadPostcssConfig(join(root, config), root);
      const { css } = await postcss(plugins).process('a{color:brand}', {
        ...options,
        from: undefined,
      });
      return css.replaceAll(/^a\{color:|\}$/gu, '');
    };
    expect(await color('.postcssrc')).toBe('navy');
    expect(await color('package.json')).toBe('teal');
    expect(await color('list.config.mjs')).toBe('pink');
    expect(await color('pairs.config.mjs')).toBe('gold');
    expect(await color('none.config.mjs')).toBe('brand');
    await expect(color('bad.config.mjs')).rejects.toThrow('cannot load the PostCSS plugin');
  });

  test('without PostCSS the message says what to install', async () => {
    const root = await outside();
    const file = join(root, 'postcss.config.mjs');
    await Bun.write(file, "export default { plugins: ['nope'] };");
    await expect(loadPostcssConfig(file, root)).rejects.toThrow('bun add -d postcss');
  });
});

test('Sass, then @import, then the plugins; the files and folders it was made from', async () => {
  const root = await project({
    'brand.cjs': BRAND,
    'postcss.config.cjs': "module.exports = { plugins: { './brand.cjs': { to: 'warn' } } };",
    'src/a.css': "@import './sub/b.css';\n@import './sub/c.scss';\n.a { color: brand }",
    'src/sub/b.css': '.b { background: url(i.png) }',
    'src/sub/c.scss': "@use 'd'; .c { .e { top: 0 } }",
    'src/sub/_d.scss': '.d { left: 0 }',
    'src/bad.css': "@import './nope.css';",
    'src/x.scss': '.x { .y { color: brand } }',
  });
  const style = await compileStyle(join(root, 'src/a.css'), root);
  expect(style.css).toContain('url("./sub/i.png")');
  expect(style.css).toContain('.c .e');
  expect(style.css).toContain('color: warn');
  expect(style.files.toSorted()).toEqual(
    ['src/sub/_d.scss', 'src/sub/b.css', 'src/sub/c.scss', 'tokens.json'].map((f) => join(root, f)),
  );
  expect(style.dirs).toEqual([{ dir: join(root, 'src'), glob: '**/*.ts' }]);
  const sass = await compileStyle(join(root, 'src/x.scss'), root);
  expect(sass.css).toContain('.x .y');
  await expect(compileStyle(join(root, 'src/bad.css'), root)).rejects.toThrow('cannot find');
  forgetPostcssConfig(root);
});

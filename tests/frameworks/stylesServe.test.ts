/** Stylesheets on the dev server and in `soroe build` (src/compile/styles/dev.ts, plugin.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import type { PluginBuilder } from 'bun';

import { refreshStyles, serveStyle, styleModule } from '../../src/compile/styles/dev';
import { setupStyles } from '../../src/compile/styles/plugin';
import { buildStatic } from '../../src/server/build/static';
import { BRAND, project, removeProjects } from '../support/styleProject';

afterAll(removeProjects);

const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('the dev server', () => {
  test('CSS Modules export their class names; assets are inlined', async () => {
    const root = await project({ 'a.module.css': '', 'dot.png': '' });
    await Bun.write(join(root, 'dot.png'), Buffer.from(PIXEL, 'base64'));
    const code = await styleModule(join(root, 'a.module.css'), {
      css: '.box { background: url(./dot.png) } .pub { background: url(/logo.png) }',
      files: [],
      dirs: [],
    });
    expect(code).toMatch(/box: "box_[\w-]+"/u);
    expect(code).toContain('data:image/png;base64');
    expect(code).toContain('/logo.png');
    expect(code).not.toContain('import.meta.hot');
    await expect(
      styleModule(join(root, 'b.css'), {
        css: '.x { background: url(./missing.png) }',
        files: [],
        dirs: [],
      }),
    ).rejects.toThrow('cannot bundle');
  });

  test('a style is written again when something it was made from changes', async () => {
    const root = await project({
      'brand.cjs': BRAND,
      'postcss.config.cjs': "module.exports = { plugins: { './brand.cjs': {} } };",
      'src/a.scss': "@use 'v';\n.a { color: brand; top: v.$t }",
      'src/_v.scss': '$t: 1px;',
      'src/c.ts': '',
    });
    const file = join(root, 'src/a.scss');
    const stub = await serveStyle(file, root);
    const target = /"(?<path>[^"]+)"/u.exec(stub)?.groups?.['path'] ?? '';
    const css = (): Promise<string> => Bun.file(target).text();
    expect(await css()).toContain('import.meta.hot.accept()');
    expect(await css()).toContain('1px');

    await Bun.write(join(root, 'src/_v.scss'), '$t: 2px;');
    await refreshStyles(root, [join(root, 'other.txt'), file]);
    expect(await css()).toContain('1px');
    await refreshStyles(root, [join(root, 'src/_v.scss')]);
    expect(await css()).toContain('2px');

    // Half-written Sass is logged, and the page keeps its CSS
    const errors = spyOn(console, 'error').mockImplementation(() => undefined);
    await Bun.write(join(root, 'src/_v.scss'), '$t: ');
    await refreshStyles(root, [join(root, 'src/_v.scss')]);
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
    expect(await css()).toContain('2px');
    await Bun.write(join(root, 'src/_v.scss'), '$t: 2px;');

    // Class names read from a folder (Tailwind): the same CSS is not written twice
    const { lastModified } = Bun.file(target);
    await refreshStyles(root, [join(root, 'src/c.ts')]);
    expect(Bun.file(target).lastModified).toBe(lastModified);

    const config = join(root, 'postcss.config.cjs');
    await Bun.write(config, 'module.exports = { plugins: [] };');
    await refreshStyles(root, [config]);
    expect(await css()).toContain('brand');
  });

  test('takes over only what Bun cannot serve itself', async () => {
    type Load = (a: { path: string }) => Promise<{ contents: string } | undefined>;
    const loaderFor = (root: string): Load => {
      const loaders: Load[] = [];
      const build = {
        config: { root },
        onResolve: () => undefined,
        onLoad: (_: unknown, fn: Load) => loaders.push(fn),
      };
      setupStyles(build as unknown as PluginBuilder);
      const load = loaders.at(-1);
      if (load === undefined) throw new Error('no loader');
      return load;
    };
    const plain = await project({
      'a.css': '.a{top:0}',
      'a.module.css': '.a{top:0}',
      'b.scss': '',
    });
    const load = loaderFor(plain);
    expect(await load({ path: join(plain, 'a.css') })).toBeUndefined();
    const cssModule = await load({ path: join(plain, 'a.module.css') });
    expect(cssModule?.contents).toStartWith('export {');
    const sass = await load({ path: join(plain, 'b.scss') });
    expect(sass?.contents).toStartWith('import ');
    const own = join(import.meta.dir, '../../src/ui/preview/styles.css');
    expect(await load({ path: own })).toBeUndefined();
    // soroe's own CSS Modules have the same problem as the project's
    const button = join(import.meta.dir, '../../src/ui/manager/shell.module.css');
    const ownModule = await load({ path: button });
    expect(ownModule?.contents).toStartWith('export {');
  });
});

test('soroe build: Sass, CSS Modules, PostCSS, public URLs and CSS imported as text', async () => {
  const root = await project({
    'brand.cjs': BRAND,
    'postcss.config.cjs': "module.exports = { plugins: { './brand.cjs': { to: 'navy' } } };",
    'soroe.config.ts': "export default { renderer: 'vanilla', stories: ['src/*.stories.ts'] };",
    'src/a.css': '.plain { color: brand; background: url(/logo.png) }',
    'src/raw.css': '.raw { color: brand }',
    'src/b.module.scss': '$c: brand;\n.box { .in { color: $c } }',
    'src/c.scss': '.c { .d { color: brand } }',
    'src/A.stories.ts': `import './a.css';
import './c.scss';
import raw from './raw.css' with { type: 'text' };
import styles from './b.module.scss';
export default { title: 'A', render: () => styles.box + raw };
export const One = {};
`,
  });
  const outDir = join(root, 'out');
  const res = await buildStatic({ cwd: root, outDir, quiet: true });
  const read = async (ext: string): Promise<string> => {
    const files = res.files.filter((f) => f.endsWith(ext));
    const texts = await Promise.all(files.map((f) => Bun.file(join(outDir, f)).text()));
    return texts.join('\n');
  };
  const [css, js] = await Promise.all([read('.css'), read('.js')]);
  expect(css).toMatch(/\.plain\{color:(?:navy|#000080);background:url\("?\/logo\.png"?\)\}/u);
  expect(css).toMatch(/\.box_[\w-]+ \.in_[\w-]+\{color:(?:navy|#000080)\}/u);
  expect(css).toMatch(/\.c \.d\{color:(?:navy|#000080)\}/u);
  expect(js).toContain('.raw { color: brand }');
});

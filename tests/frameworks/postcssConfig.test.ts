/** The project's PostCSS config (src/styles/postcssConfig.ts): where it is searched and how it is read. */
import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { findPostcssConfig, loadPostcssConfig } from '../../src/styles/postcssConfig';
import { BRAND, outside, project, removeProjects } from '../styleProject';

afterAll(removeProjects);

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
    // What is above the workspace is another project's
    const inner = await project({
      '.postcssrc.json': '{ "plugins": {} }',
      'pnpm/pnpm-workspace.yaml': '',
      'pnpm/a/package.json': '{}',
      'lerna/lerna.json': '{}',
      'lerna/a/package.json': '{}',
    });
    expect(findPostcssConfig(join(inner, 'pnpm/a'))).toBeUndefined();
    expect(findPostcssConfig(join(inner, 'lerna/a'))).toBeUndefined();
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

  test('`true` is no options, `false` is no parser, and a syntax may be a module without a default', async () => {
    const root = await project({
      'given.cjs': "module.exports = (...options) => ({ postcssPlugin: 'given', options });",
      'syntax.mjs': 'export const parse = () => {};\nexport const stringify = () => {};',
      'a.config.mjs':
        "export default { parser: false, syntax: './syntax.mjs', plugins: { './given.cjs': true } };",
      'b.config.mjs': "export default { plugins: { './given.cjs': { a: 1 } } };",
    });
    const plain = await loadPostcssConfig(join(root, 'a.config.mjs'), root);
    expect(Object.keys(plain.options)).toEqual(['syntax']);
    expect(plain.options['syntax']).toHaveProperty('parse');
    expect(plain.plugins).toEqual([expect.any(Function)]);
    const { plugins } = await loadPostcssConfig(join(root, 'b.config.mjs'), root);
    expect(plugins).toEqual([{ postcssPlugin: 'given', options: [{ a: 1 }] }]);
  });

  test('uses the PostCSS of a plugin when the project has none of its own', async () => {
    const root = await outside();
    const files = {
      'node_modules/plug/index.js': "module.exports = () => ({ postcssPlugin: 'plug' });",
      'node_modules/plug/node_modules/postcss/index.js':
        "module.exports = () => ({ process: () => 'of the plugin' });",
      'object.config.mjs': 'export default { plugins: { plug: {} } };',
      'list.config.mjs': "export default { plugins: ['plug'] };",
    };
    await Promise.all(
      Object.entries(files).map(([name, text]) => Bun.write(join(root, name), text)),
    );
    for (const config of ['object.config.mjs', 'list.config.mjs']) {
      // oxlint-disable-next-line no-await-in-loop -- 1 つずつ見る
      const { postcss, plugins } = await loadPostcssConfig(join(root, config), root);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await Promise.resolve<unknown>(postcss(plugins).process('', {}))).toBe(
        'of the plugin',
      );
    }
  });

  test('without PostCSS the message says what to install', async () => {
    const root = await outside();
    const file = join(root, 'postcss.config.mjs');
    await Bun.write(file, "export default { plugins: ['nope'] };");
    await expect(loadPostcssConfig(file, root)).rejects.toThrow('bun add -d postcss');
  });
});

import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import {
  isOwnFile,
  packageDir,
  resolveExports,
  setupSingleCopy,
} from '../../src/compile/bundler/singleCopy';

describe('one copy of each framework', () => {
  test('リンクで入れたとき、soroe の中から読む vue はプロジェクトのものになる', async () => {
    const root = await mkdtemp(join(tmpdir(), 'soroe-single-'));
    try {
      await Bun.write(
        join(root, 'node_modules/vue/package.json'),
        JSON.stringify({
          name: 'vue',
          type: 'module',
          exports: { '.': { node: './server.js', browser: './browser.js' } },
        }),
      );
      await Bun.write(
        join(root, 'node_modules/vue/browser.js'),
        "export const version = 'project-browser';",
      );
      await Bun.write(
        join(root, 'node_modules/vue/server.js'),
        "export const version = 'project-server';",
      );
      const fixture = resolve(import.meta.dir, '../fixtures/singleCopy/usesVue.ts');
      await Bun.write(
        join(root, 'entry.ts'),
        `export { version } from ${JSON.stringify(fixture)};`,
      );
      const out = await Bun.build({
        entrypoints: [join(root, 'entry.ts')],
        root,
        plugins: [{ name: 'single-copy', setup: setupSingleCopy }],
      });
      const [bundle] = out.outputs;
      const code = bundle === undefined ? '' : await bundle.text();
      expect(code).toContain('project-browser');
      expect(code).not.toContain('project-server');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test('自身のファイルかどうかとパッケージの場所', () => {
    const renderer = resolve(import.meta.dir, '../../src/compile/frameworks/nextjs/renderer.tsx');
    expect(isOwnFile(renderer)).toBe(true);
    expect(isOwnFile(resolve(import.meta.dir, '../../node_modules/react/index.js'))).toBe(false);
    expect(isOwnFile(join(tmpdir(), 'x.ts'))).toBe(false);
    expect(packageDir('react', import.meta.dir)).toBe(
      resolve(import.meta.dir, '../../node_modules/react'),
    );
    expect(packageDir('no-such-package-xyz', import.meta.dir)).toBeUndefined();
  });

  test('exports の解決（条件・* のパターン・文字列）', () => {
    const exports = {
      '.': { types: './a.d.ts', browser: { import: './b.mjs' }, default: './c.js' },
      './internal/*': { default: './src/internal/*/index.js' },
      './list': [{ worker: './w.js' }, './l.js'],
      './package.json': './package.json',
    };
    expect(resolveExports(exports, '.')).toBe('./b.mjs');
    expect(resolveExports(exports, './internal/client')).toBe('./src/internal/client/index.js');
    expect(resolveExports(exports, './list')).toBe('./l.js');
    expect(resolveExports(exports, './missing')).toBeUndefined();
    expect(resolveExports('./index.js', '.')).toBe('./index.js');
    expect(resolveExports('./index.js', './x')).toBeUndefined();
    expect(resolveExports({ import: './i.js', require: './r.cjs' }, '.')).toBe('./i.js');
    expect(resolveExports({ import: './i.js' }, './x')).toBeUndefined();
    expect(resolveExports(null, '.')).toBeUndefined();
    expect(resolveExports({ '.': { node: './n.js' } }, '.')).toBeUndefined();
  });
});

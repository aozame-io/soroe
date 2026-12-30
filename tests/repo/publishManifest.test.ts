import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  declarationOf,
  entries,
  publishManifest,
  publishManifestOf,
  withPublishManifest,
} from '../../scripts/release/publishManifest';

const all = (): boolean => true;

describe('公開する package.json（型の宣言）', () => {
  test('ソースの場所から、宣言の場所が決まる', () => {
    expect(declarationOf('./src/index.ts')).toBe('./dts/src/index.d.ts');
    expect(declarationOf('./src/story/renderers/react.tsx')).toBe(
      './dts/src/story/renderers/react.d.ts',
    );
  });

  test('入口は exports が指すソースだけ（JS・JSON・もう宣言のものは違う）', () => {
    expect(
      entries({
        exports: {
          '.': './src/index.ts',
          './react': './src/react.tsx',
          './vitest': { types: './src/vitest.ts', default: './bin/vitest.js' },
          './typed': { types: './src/index.d.ts', default: './src/index.js' },
          './package.json': './package.json',
        },
        imports: { '#ui': './packages/ui/src/index.ts' },
      }),
    ).toEqual(['./src/index.ts', './src/react.tsx', './src/vitest.ts']);
  });

  test('exports のソースに types を足し、動かすファイルは変えない', () => {
    const published = publishManifest(
      {
        name: 'a',
        files: ['src'],
        exports: {
          '.': './src/index.ts',
          './vitest': { types: './src/vitest.ts', default: './bin/vitest.js' },
          './package.json': './package.json',
        },
      },
      all,
    );
    expect(published['exports']).toEqual({
      '.': { types: './dts/src/index.d.ts', default: './src/index.ts' },
      './vitest': { types: './dts/src/vitest.d.ts', default: './bin/vitest.js' },
      './package.json': './package.json',
    });
    expect(published['files']).toEqual(['src', 'dts']);
  });

  test('types は条件の先頭に来る（先に書いた条件が使われる）', () => {
    const published = publishManifest({ name: 'a', exports: { '.': './src/index.ts' } }, all);
    expect(Object.keys((published['exports'] as Record<string, object>)['.'] ?? {})).toEqual([
      'types',
      'default',
    ]);
  });

  test('imports は、宣言があるものだけ types を足す。`*` のある別名はそのまま', () => {
    const published = publishManifest(
      {
        name: 'a',
        exports: { '.': './src/index.ts' },
        imports: {
          '#ui': './packages/ui/src/index.ts',
          '#jsx': './packages/ui/jsx/runtime.soroe.ts',
          '#ui/*': './packages/ui/src/*.ts',
          '#internal/*': './src/*',
        },
      },
      (declaration) => !declaration.includes('/jsx/'),
    );
    expect(published['imports']).toEqual({
      '#ui': { types: './dts/packages/ui/src/index.d.ts', default: './packages/ui/src/index.ts' },
      '#jsx': './packages/ui/jsx/runtime.soroe.ts',
      '#ui/*': './packages/ui/src/*.ts',
      '#internal/*': './src/*',
    });
  });

  test('exports の宣言が 1 つでも無ければ止める', () => {
    expect(() =>
      publishManifest(
        { name: '@soroe/a', exports: { '.': './src/index.ts', './b': './src/b.ts' } },
        (declaration) => declaration.endsWith('index.d.ts'),
      ),
    ).toThrow('./dts/src/b.d.ts');
  });

  test('開発用の workspaces を外す', () => {
    const published = publishManifest(
      { name: 'a', workspaces: ['packages/*'], '//workspaces': '説明', exports: {} },
      all,
    );
    expect(published).toEqual({ name: 'a', exports: {} });
  });

  test('ソースを出さないパッケージ（JS と手書きの宣言）は、何も足さない', () => {
    const raw = {
      name: 'a',
      files: ['src'],
      exports: { '.': { types: './src/index.d.ts', default: './src/index.js' } },
    };
    expect(publishManifest(raw, all)).toEqual(raw);
  });
});

describe('パッケージのフォルダから、公開する package.json を作る', () => {
  const original = `${JSON.stringify({ name: 'a', exports: { '.': './src/index.ts' } })}\n`;
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'soroe-manifest-'));
    await Bun.write(join(dir, 'package.json'), original);
    await Bun.write(join(dir, 'src/index.ts'), 'export const a = 1;\n');
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));
  const current = (): Promise<string> => readFile(join(dir, 'package.json'), 'utf8');

  test('宣言をまだ作っていなければ止まり、package.json は書き換えない', async () => {
    let failure: unknown;
    try {
      await withPublishManifest(dir, () => Promise.resolve());
    } catch (error) {
      failure = error;
    }
    expect(String(failure)).toContain('./dts/src/index.d.ts');
    expect(await current()).toBe(original);
  });

  test('いまある宣言で作る', async () => {
    await Bun.write(join(dir, 'dts/src/index.d.ts'), 'export declare const a = 1;\n');
    expect(await publishManifestOf(dir)).toEqual({
      name: 'a',
      files: ['dts'],
      exports: { '.': { types: './dts/src/index.d.ts', default: './src/index.ts' } },
    });
  });

  test('動かしているあいだだけ公開用になり、終わったら元に戻る', async () => {
    const during = await withPublishManifest(dir, current);
    expect(during).toContain('"types": "./dts/src/index.d.ts"');
    expect(await current()).toBe(original);
  });

  test('途中で落ちても元に戻る', async () => {
    let failure: unknown;
    try {
      await withPublishManifest(dir, () => Promise.reject(new Error('npm pack が落ちた')));
    } catch (error) {
      failure = error;
    }
    expect(String(failure)).toContain('npm pack が落ちた');
    expect(await current()).toBe(original);
  });

  test('package.json がオブジェクトでなければ止める', async () => {
    const broken = await mkdtemp(join(tmpdir(), 'soroe-manifest-'));
    await Bun.write(join(broken, 'package.json'), '[]');
    let failure: unknown;
    try {
      await publishManifestOf(broken);
    } catch (error) {
      failure = error;
    }
    await rm(broken, { recursive: true, force: true });
    expect(String(failure)).toContain('オブジェクトではない');
  });
});

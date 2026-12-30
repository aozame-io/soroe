import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { prune, readsBun, unclosed } from '../../scripts/release/declarationImports';

let dir = '';

async function put(path: string, text: string): Promise<void> {
  await mkdir(dirname(join(dir, path)), { recursive: true });
  await writeFile(join(dir, path), text);
}

async function left(): Promise<string[]> {
  const paths = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: join(dir, 'dts') }));
  return paths.toSorted();
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-prune-'));
  await put(
    'package.json',
    JSON.stringify({
      name: 'made-up',
      exports: { '.': './src/index.ts', './page': './src/page.ts', './data': './src/data.json' },
      imports: { '#parts': './parts/src/index.ts', '#unused': './parts/src/unused.ts' },
    }),
  );
  // 入口と、入口の型に出てくるもの
  await put(
    'dts/src/index.d.ts',
    "import type { Shape } from './shape.js';\nexport { helper } from './deep/helper.js';\nexport declare const shape: Shape;\n",
  );
  await put(
    'dts/src/shape.d.ts',
    "export type Shape = import('./deep/size.js').Size & { name: string };\n",
  );
  await put('dts/src/deep/helper.d.ts', 'export declare function helper(): void;\n');
  await put('dts/src/deep/size.d.ts', 'export type Size = { width: number };\n');
  // 別名で読む宣言と、`.svelte` の宣言
  await put(
    'dts/src/page.d.ts',
    "import type { Part } from '#parts';\nexport { default as Story } from './Story.svelte.js';\nexport declare const part: Part;\n",
  );
  await put('dts/src/Story.svelte.d.ts', 'declare const Story: unknown;\nexport default Story;\n');
  await put('dts/parts/src/index.d.ts', 'export type Part = { id: string };\n');
  // 実装が使うだけで、どの入口の型にも出てこないもの
  await put('dts/src/server.d.ts', "export { run } from './inner/run.js';\n");
  await put('dts/src/inner/run.d.ts', 'export declare function run(): void;\n');
  await put('dts/src/inner/more/options.d.ts', 'export type Options = { port: number };\n');
  await put('dts/parts/src/unused.d.ts', 'export type Unused = string;\n');
  // コメントに書いてあるだけのパスは、読んだことにしない
  await put('dts/src/deep/note.d.ts', 'export type Note = string;\n');
  await put(
    'dts/src/deep/helper.d.ts',
    "// import './note.js'\nexport declare function helper(): void;\n",
  );
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('入口からたどれない宣言を配らない', () => {
  test('入口の型に出てくる宣言だけを残し、空いたフォルダも消す', async () => {
    const removed = await prune(dir);
    expect(await left()).toEqual([
      'parts/src/index.d.ts',
      'src/Story.svelte.d.ts',
      'src/deep/helper.d.ts',
      'src/deep/size.d.ts',
      'src/index.d.ts',
      'src/page.d.ts',
      'src/shape.d.ts',
    ]);
    expect(removed).toBe(5);
  });

  test('残った宣言は、残った宣言だけを読む', async () => {
    expect(await unclosed(dir)).toEqual([]);
  });

  test('もう一度かけても、何も消さない', async () => {
    expect(await prune(dir)).toBe(0);
  });
});

describe('宣言が宣言だけを読む', () => {
  test('先の無いパス・ソースに戻る別名は、閉じていない所として返す', async () => {
    await put('vendor/lib.js', 'export const lib = 1;\n');
    await put('vendor/lib.d.ts', 'export declare const lib: number;\n');
    await put(
      'package.json',
      JSON.stringify({
        name: 'made-up',
        exports: { '.': './src/index.ts' },
        imports: {
          '#parts': './parts/src/index.ts',
          '#vendor/*': './vendor/*',
          '#src/*': './src/*',
        },
      }),
    );
    await put(
      'dts/src/ext/aliases.d.ts',
      [
        "import type { Part } from '#parts';",
        "import type { lib } from '#vendor/lib.js';",
        "import type { Source } from '#src/index.ts';",
        "import type { Nothing } from '#nothing';",
        '',
      ].join('\n'),
    );
    await put('dts/src/ext/entry.d.ts', "import type { Missing } from './missing';\n");
    const found = await unclosed(dir);
    expect(found.toSorted()).toEqual([
      `${join(dir, 'dts/src/ext/aliases.d.ts')}: #nothing`,
      `${join(dir, 'dts/src/ext/aliases.d.ts')}: #src/index.ts`,
      `${join(dir, 'dts/src/ext/entry.d.ts')}: ./missing`,
    ]);
  });

  test('開発にだけ要るパッケージの名前は、使う側に入らないので返す', async () => {
    await put(
      'package.json',
      JSON.stringify({
        name: 'made-up',
        exports: { '.': './src/index.ts' },
        peerDependencies: { react: '>=18' },
        // 範囲の無い任意の peer も、使う側に入っている
        peerDependenciesMeta: { react: { optional: true }, vue: { optional: true } },
        devDependencies: { react: '19.0.0', vue: '3.5.0', valibot: '1.0.0' },
      }),
    );
    await rm(join(dir, 'dts/src'), { recursive: true });
    await put(
      'dts/src/index.d.ts',
      [
        "import type { ReactNode } from 'react';",
        "import type { App } from 'vue';",
        "import type { BunPlugin } from 'bun';",
        "export declare const model: import('valibot').Schema<import('valibot').Brand>;",
        '',
      ].join('\n'),
    );
    expect(await unclosed(dir)).toEqual([`${join(dir, 'dts/src/index.d.ts')}: valibot`]);
  });

  test('Bun の型は、Bun のプラグインの入口からだけ読める', async () => {
    await put(
      'package.json',
      JSON.stringify({
        name: 'made-up',
        exports: {
          '.': './src/index.ts',
          './vue/plugin': './src/plugin.ts',
          './compat': './src/compat.ts',
        },
      }),
    );
    await put('dts/src/index.d.ts', "export type { Options } from './options.js';\n");
    await put('dts/src/options.d.ts', "import type { BunPlugin } from 'bun';\n");
    await put('dts/src/plugin.d.ts', "import type { BunPlugin } from 'bun';\n");
    await put(
      'dts/src/compat.d.ts',
      '/** Runs `Bun.build` */\ndeclare const plugin: Bun.BunPlugin;\n',
    );
    const found = await readsBun(dir);
    expect(found.toSorted()).toEqual([
      `${join(dir, 'dts/src/compat.d.ts')}: bun`,
      `${join(dir, 'dts/src/options.d.ts')}: bun`,
    ]);
    await put('dts/src/options.d.ts', '/** For `Bun.build` */\nexport type Options = string;\n');
    await put('dts/src/compat.d.ts', 'export {};\n');
    expect(await readsBun(dir)).toEqual([]);
  });
});

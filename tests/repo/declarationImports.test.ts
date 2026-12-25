import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { prune, unclosed, withExtensions } from '../../scripts/declarationImports';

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
  // 別名で読む宣言と、名前が 2 つある宣言（`.svelte` などは `X.svelte.d.ts` と `X.d.svelte.ts`）
  await put(
    'dts/src/page.d.ts',
    "import type { Part } from '#parts';\nexport { default as Story } from './Story.svelte';\nexport declare const part: Part;\n",
  );
  await put('dts/src/Story.svelte.d.ts', 'declare const Story: unknown;\nexport default Story;\n');
  await put('dts/src/Story.d.svelte.ts', 'declare const Story: unknown;\nexport default Story;\n');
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
      'src/Story.d.svelte.ts',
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

describe('宣言の相対パスに拡張子を書く', () => {
  test('横の宣言・フォルダの index を指す形にし、もう拡張子のあるものと先の無いものは変えない', async () => {
    await put('dts/src/ext/a.d.ts', 'export type A = 1;\n');
    await put('dts/src/ext/folder/index.d.ts', 'export type B = 2;\n');
    await put('dts/src/ext/Story.svelte.d.ts', 'export type C = 3;\n');
    await put('dts/src/ext/Story.d.svelte.ts', 'export type C = 3;\n');
    await put(
      'dts/src/ext/entry.d.ts',
      [
        "import type { A } from './a';",
        'import type { B } from "./folder";',
        "import type { A as Again } from './a.js';",
        "import type { C } from './Story.svelte';",
        "import type { Missing } from './missing';",
        "import type { Outside } from 'some-package';",
        '',
      ].join('\n'),
    );
    await withExtensions(join(dir, 'dts/src/ext/entry.d.ts'));
    expect(await readFile(join(dir, 'dts/src/ext/entry.d.ts'), 'utf8')).toBe(
      [
        "import type { A } from './a.js';",
        'import type { B } from "./folder/index.js";',
        "import type { A as Again } from './a.js';",
        "import type { C } from './Story.svelte';",
        "import type { Missing } from './missing';",
        "import type { Outside } from 'some-package';",
        '',
      ].join('\n'),
    );
  });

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
    const found = await unclosed(dir);
    expect(found.toSorted()).toEqual([
      `${join(dir, 'dts/src/ext/aliases.d.ts')}: #nothing`,
      `${join(dir, 'dts/src/ext/aliases.d.ts')}: #src/index.ts`,
      `${join(dir, 'dts/src/ext/entry.d.ts')}: ./missing`,
    ]);
  });
});

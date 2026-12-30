import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { bundleTypes } from '../../scripts/vendor/bundleTypes';

let dir = '';
let entry = '';

beforeAll(async () => {
  // リポジトリの中に置く。型の検査に、ここの node_modules の型を使わせるため
  const cache = join(import.meta.dir, '../../node_modules/.cache');
  await mkdir(cache, { recursive: true });
  dir = await mkdtemp(join(cache, 'soroe-bundle-types-'));
  entry = join(dir, 'index.ts');
  await Promise.all([
    Bun.write(
      join(dir, 'size.ts'),
      'export type Size = { width: number };\nexport type Unread = 1;\n',
    ),
    Bun.write(
      entry,
      `import type { Matcher } from '@testing-library/dom';
import type { Size } from './size';
/** 幅を足す */
export const widen = (size: Size): Size => ({ width: size.width + 1 });
/** 実装がほかにあるもの */
export declare const elsewhere: Matcher;
`,
    ),
  ]);
});

afterAll(() => rm(dir, { recursive: true, force: true }));

test('入口からたどれる型だけを 1 枚にし、パッケージは import のまま残す', async () => {
  const text = await bundleTypes(entry);
  expect(text).toContain('type Size = {');
  expect(text).not.toContain('Unread');
  expect(text).toContain('/** 幅を足す */');
  expect(text).toMatch(/import .*Matcher.* from ['"]@testing-library\/dom['"]/u);
});

test('`declare` だけの名前も、値として出す', async () => {
  const text = await bundleTypes(entry);
  expect(text).toContain('export declare const elsewhere: Matcher;');
});

test.each([
  ['無いパッケージ', "export { Gone } from 'no-such-package';\n", 'no-such-package'],
  ['無い名前', "import { Gone } from './size';\nexport type Lost = Gone;\n", 'Gone'],
  ['2 か所にある名前', "export * from './one';\nexport * from './two';\n", '"both"'],
])('%sを読んでいれば、any にせずに止まる', async (_what, text, named) => {
  const reading = bundleTypes(entry, {
    inline: true,
    prepare: async (out) => {
      await Promise.all(
        Object.entries({
          'index.d.ts': text,
          'index-2.d.ts': text,
          'one.d.ts': 'export declare const both: 1;\n',
          'two.d.ts': 'export declare const both: 2;\n',
        }).map(([name, written]) => Bun.write(join(out, name), written)),
      );
    },
  });
  const broken = await reading.catch(Bun.inspect);
  expect(broken).toContain('の型の宣言を作れない');
  expect(broken).toContain(named);
});

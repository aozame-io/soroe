/**
 * TypeScript のソースから、型の宣言（.d.ts）を 1 枚に束ねる。`packages/<名前>/pack.ts` と scripts/vendor.ts が使う。
 *
 * 1. `bun build --dts` が型を検査し、ソース 1 つごとに `.d.ts` を書く
 * 2. rolldown-plugin-dts が、入口からたどれるものだけを 1 枚にまとめる
 *
 * 1 枚にするのは、配るファイルを増やさないため（Soroe UI は約 390 枚になり、それがフレームワークの数だけ要る）。
 * どちらも `typescript` を使わない（rolldown-plugin-dts が要るのは、`.ts` を直に渡したときだけ）。
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join, parse, relative, resolve } from 'node:path';

import { rolldown } from 'rolldown';
import { dts } from 'rolldown-plugin-dts';

const ROOT = resolve(import.meta.dir, '..');
// node_modules の下に置く。同じ版の型（react など）を、ここから上にたどって見つけさせるため
const WORK = join(ROOT, 'node_modules/.cache');

type Options = {
  /** package.json の `imports`・`exports` を引く条件（`react` など） */
  conditions?: string[];
  /** パッケージの型も束ねる。無ければ `import … from 'react'` のまま残す */
  inline?: boolean;
  /** 束ねる前に、書き出した宣言（このフォルダ）を直す */
  prepare?: (dir: string) => Promise<void>;
};

/** 型の検査は、リポジトリの決まりで行う。`types` は空にして、bun の型が宣言に出ないようにする */
async function config(dir: string, conditions: string[]): Promise<string> {
  const path = join(dir, 'tsconfig.json');
  await Bun.write(
    path,
    JSON.stringify({
      extends: join(ROOT, 'tsconfig.json'),
      compilerOptions: { customConditions: conditions, types: [] },
      include: [join(ROOT, 'types')],
    }),
  );
  return path;
}

/** `entry` から出しているものの型の宣言を、1 枚にした文字列 */
export async function bundleTypes(entry: string, options: Options = {}): Promise<string> {
  const { conditions = [], inline = false, prepare } = options;
  await mkdir(WORK, { recursive: true });
  const dir = await mkdtemp(join(WORK, 'soroe-types-'));
  try {
    const out = join(dir, 'out');
    await Bun.build({
      entrypoints: [entry],
      outdir: out,
      dts: true,
      // `.d.ts` しか使わない。これがあると、実験中の .aot.ts を書かない
      minify: { identifiers: true },
      tsconfig: await config(dir, conditions),
      conditions,
      packages: inline ? 'bundle' : 'external',
    });
    await prepare?.(out);
    const { name } = parse(entry);
    // 束ねた JS に無い名前（`declare` だけのもの）が 1 つでもあると、元の形はこちらにあり、`<名前>.d.ts` は
    // その名前を型としてしか使えない形で出し直すだけになる
    const whole = join(out, `${name}-2.d.ts`);
    const hasWhole = await Bun.file(whole).exists();
    const bundle = await rolldown({
      input: hasWhole ? whole : join(out, `${name}.d.ts`),
      // 束ねるのに掛かった時間の知らせは要らない
      checks: { bundlerTimings: false },
      external: (id) => !inline && /^[^./]/u.test(id),
      // generator: `.ts` を渡さないので動かないが、決めておかないと `typescript` を読みに行く
      plugins: [dts({ dtsOnly: true, generator: 'oxc', tsconfig: false })],
      onLog: (_level, { message }) => {
        // 解決できない名前や束ねられない書き方は、黙って any になるので止める
        throw new Error(message);
      },
    });
    const { output } = await bundle.generate({ format: 'es' });
    await bundle.close();
    if (output.length !== 1) throw new Error(`宣言が ${String(output.length)} 枚に分かれた`);
    // 使う側に無いパッケージの型は、黙って any になる
    if (inline && output[0].imports.length > 0)
      throw new Error(`束ねられていない: ${output[0].imports.join(' ')}`);
    return output[0].code;
  } catch (error) {
    throw new Error(`${relative(ROOT, entry)} の型の宣言を作れない`, { cause: error });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

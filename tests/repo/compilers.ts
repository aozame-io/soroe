/**
 * 使う側の TypeScript。Soroe は typescript に依存しないので、ここに書いた版を npm から、試験だけの置き場所
 * （node_modules/.cache）に入れる。1 度入れたら、版を変えるまで使い回す。
 * 7 は Go で書き直された別の実装で、6 から上げていない人も多いので、両方で見る。Dependabot はここを読まないので、
 * 版は手で上げる。
 */
import { rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const VERSIONS = { 'tsc 7': '7.1.2', 'tsc 6': '6.0.3' } as const;

/** 入れた `typescript` の場所。`tsc` は、その下の bin/tsc */
export type Compiler = { label: keyof typeof VERSIONS; dir: string };

async function installed(label: Compiler['label']): Promise<Compiler> {
  const version = VERSIONS[label];
  const home = resolve(import.meta.dir, '../../node_modules/.cache/soroe-typescript', version);
  const dir = join(home, 'node_modules/typescript');
  if (await Bun.file(join(dir, 'package.json')).exists()) return { label, dir };
  // 途中で止まった分を「入っている」と見ないように、入れ終わってから名前を付ける
  const making = `${home}-${String(process.pid)}`;
  await Bun.write(
    join(making, 'package.json'),
    JSON.stringify({ private: true, dependencies: { typescript: version } }),
  );
  await Bun.$`${process.execPath} install`.cwd(making).quiet();
  await rm(home, { recursive: true, force: true });
  await rename(making, home);
  return { label, dir };
}

export const compilers = (): Promise<Compiler[]> =>
  Promise.all([installed('tsc 7'), installed('tsc 6')]);

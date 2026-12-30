/**
 * 配る大きさと、ビルドが読む量に上限を置く（`mise run test:budget`）。増えたことに、増やした PR で気づくため。
 *
 *   bun tests/checks/budget.ts            上限（tests/checks/budget.json）と比べ、超えていたら落とす
 *   bun tests/checks/budget.ts --update   いまの値に余裕（3%）を足して、上限を書き直す
 *
 * **なぜ要るか。** 0.0.1 から 0.0.4 までに、入れたあとの大きさは 11.4 MB から 17.2 MB に、120 ストーリーのビルドは
 * 約 50 ms 遅くなっていた。1 つずつは小さく、どの PR でも気づかなかった。CI での利用がいちばん多いので、入れる時間と
 * ビルドの時間は、機能と同じく守るものとして数える。
 *
 * **何を数えるか。** どれも、同じソースなら毎回同じになる数。時間は数えない（同じ機械でも 1 回ごとに 50 ms ほど揺れ、
 * 上限にすると関係のない PR が落ちる。参考として出すだけ）。
 * - 公開する tarball ごとの、ファイルの数・ほどいた大きさ・tarball の大きさ。ファイルの数を見るのは、npm が入れる時間と
 *   ディスク（1 ファイルごとに 4 KB 単位）が、大きさよりも数で決まるから
 * - examples/react のビルドが読み込む Soroe のモジュールの数と大きさ（Soroe はソースのまま動くので、読む分だけ起動が遅くなる）
 * - そのビルドが書き出すファイルの数と大きさ
 * - そのうち、開いてすぐ読むスクリプトとスタイルの大きさ（gzip）。index.html と iframe.html が名前で読むもの。開いたときに
 *   読むはずのものが、だれも気づかないうちに最初の読み込みへ戻るのを防ぐ
 *
 * **超えたら。** まず減らせないかを見る。要る増加なら `--update` で上限を上げ、理由を PR に書く（上限の差分がレビューに出る）。
 */
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

type Numbers = Record<string, number>;
type Budget = { packages: Record<string, Numbers>; build: Numbers };

const root = resolve(import.meta.dir, '../..');
const FILE = join(root, 'tests/checks/budget.json');
/** 上限を書き直すときに足す余裕。小さい直しのたびに上限を触らずに済み、大きい増加は通さない幅 */
const ROOM = 1.03;
const KB = 1024;
const work = await mkdtemp(join(tmpdir(), 'soroe-budget-'));

const kb = (bytes: number): number => Math.ceil(bytes / KB);
const size = (path: string): number => Bun.file(path).size;

async function folder(dir: string): Promise<{ files: number; bytes: number }> {
  const items = await readdir(dir, { recursive: true, withFileTypes: true });
  const sizes = items.filter((i) => i.isFile()).map((i) => size(join(i.parentPath, i.name)));
  return { files: sizes.length, bytes: sizes.reduce((sum, bytes) => sum + bytes, 0) };
}

/** 2 つのページが、開いてすぐ読むスクリプトとスタイルの大きさ（gzip） */
async function firstLoad(outDir: string): Promise<number> {
  const pages = await Promise.all(
    ['index.html', 'iframe.html'].map((name) => Bun.file(join(outDir, name)).text()),
  );
  const paths = pages.flatMap((html) =>
    [...html.matchAll(/assets\/[\w.-]+\.(?:js|css)/gu)].map(([path]) => path),
  );
  if (paths.length < 4) throw new Error('budget: ページが読むスクリプトとスタイルが見つからない');
  const sizes = await Promise.all(
    [...new Set(paths)].map(async (path) => {
      const bytes = await Bun.file(join(outDir, path)).bytes();
      return Bun.gzipSync(bytes).length;
    }),
  );
  return sizes.reduce((sum, bytes) => sum + bytes, 0);
}

/**
 * ビルドを 1 回、このプロセスの中で動かす。読み込んだモジュールは `require.cache` に残るので、
 * Soroe のもの（src・vendor・packages）だけを数える。ほかの import より先に動かす（数に混ぜないため）
 */
async function build(): Promise<Numbers> {
  const outDir = join(work, 'catalog');
  // 前のビルドの残り（.soroe のキャッシュ）で、読むモジュールが変わらないように
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  const { buildStatic } = await import('../../src/server/build/static');
  const started = performance.now();
  await buildStatic({ cwd: join(root, 'examples/react'), outDir, quiet: true });
  const ms = Math.round(performance.now() - started);
  const own = ['src', 'vendor', 'packages'].map((name) => join(root, name) + sep);
  // oxlint-disable-next-line unicorn/prefer-module -- 読み込んだモジュールの一覧は、ここにしか無い（import したものも入る）
  const loaded = Object.keys(require.cache)
    .map((key) => key.split('?')[0] ?? key)
    .filter((path) => own.some((prefix) => path.startsWith(prefix)));
  const output = await folder(outDir);
  console.log(`build: examples/react ${String(ms)} ms（参考。上限は無い）`);
  return {
    modules: loaded.length,
    sourceKB: kb(loaded.reduce((sum, path) => sum + size(path), 0)),
    outputFiles: output.files,
    outputKB: kb(output.bytes),
    firstLoadKB: kb(await firstLoad(outDir)),
  };
}

/** tarball 1 つの、ファイルの数・ほどいた大きさ・tarball の大きさ */
async function tarball(path: string): Promise<Numbers> {
  const into = join(work, `unpacked-${String(Bun.hash(path))}`);
  await Bun.$`mkdir -p ${into} && tar -xzf ${path} -C ${into}`.quiet();
  const { files, bytes } = await folder(into);
  return { files, unpackedKB: kb(bytes), packedKB: kb(size(path)) };
}

async function packagesNow(): Promise<Record<string, Numbers>> {
  const { declarations } = await import('../../scripts/release/declarations');
  const { manifest, packages } = await import('../../scripts/release/releasePackages');
  const { packTarball } = await import('../../scripts/release/packTarball');
  await declarations();
  const dirs = await packages();
  // npx が同じ npm を同時に取りに行かないように、1 つずつ包む
  const rows = await Array.fromAsync(dirs, async (dir): Promise<[string, Numbers]> => {
    const { name } = await manifest(dir);
    return [name, await tarball(await packTarball(dir, work))];
  });
  return Object.fromEntries(rows.toSorted(([a], [b]) => a.localeCompare(b)));
}

/** 上限を超えた数と、上限の無い数を、文にして返す */
function over(where: string, now: Numbers, limits: Numbers | undefined): string[] {
  if (limits === undefined) return [`${where}: 上限が無い（--update で足す）`];
  return Object.entries(now).flatMap(([key, value]) => {
    const limit = limits[key];
    if (limit === undefined) return [`${where} ${key}: 上限が無い（--update で足す）`];
    return value > limit ? [`${where} ${key}: ${String(value)}（上限 ${String(limit)}）`] : [];
  });
}

const withRoom = (now: Numbers): Numbers =>
  Object.fromEntries(Object.entries(now).map(([key, value]) => [key, Math.ceil(value * ROOM)]));

function table(where: string, now: Numbers, limits: Numbers | undefined): void {
  const cells = Object.entries(now).map(
    ([key, value]) => `${key} ${String(value)}/${String(limits?.[key] ?? '-')}`,
  );
  console.log(`${where}: ${cells.join('  ')}`);
}

try {
  const now: Budget = { build: await build(), packages: await packagesNow() };
  if (process.argv.includes('--update')) {
    const next: Budget = {
      packages: Object.fromEntries(
        Object.entries(now.packages).map(([name, numbers]) => [name, withRoom(numbers)]),
      ),
      build: withRoom(now.build),
    };
    await Bun.write(FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`budget: ${FILE} を書き直した`);
  } else {
    const limits = (await Bun.file(FILE).json()) as Budget;
    table('build', now.build, limits.build);
    Object.entries(now.packages).forEach(([name, numbers]) => {
      table(name, numbers, limits.packages[name]);
    });
    const problems = [
      ...over('build', now.build, limits.build),
      ...Object.entries(now.packages).flatMap(([name, numbers]) =>
        over(name, numbers, limits.packages[name]),
      ),
    ];
    if (problems.length > 0) {
      console.error(
        [
          'budget: 上限を超えた（いまの値/上限は上の表）',
          ...problems.map((problem) => `  ${problem}`),
          '  まず減らせないかを見る。要る増加なら `mise run test:budget -- --update` で上限を上げ、理由を PR に書く',
        ].join('\n'),
      );
      process.exitCode = 1;
    } else console.log('budget: ok');
  }
} finally {
  await rm(work, { recursive: true, force: true });
}

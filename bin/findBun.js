// @ts-check
/**
 * soroe を動かす bun の実行ファイルを探す（bin/cli.js から呼ばれる）。
 *
 * **Node で動く素の JS で書く。** npm / pnpm / yarn で入れた人の手元には bun が無いかもしれず、
 * この段階ではまだ Node しか当てにできない。Node は node_modules の中の .ts を型を消して
 * 動かしてくれないので、TypeScript にはせず JSDoc で型を付ける（tsconfig の checkJs で見る）。
 *
 * 探す順番（最初に見つかったものを使う）:
 *   1. 環境変数 `SOROE_BUN` に書かれたパス（明示の指定がいちばん強い）
 *   2. いま動いているのが bun なら、その bun 自身（必要な版以上のときだけ）
 *   3. PATH の `bun`（必要な版以上のときだけ。手元に入れた bun があればそれを使う。
 *      npm などの `exec` / `run` では依存の bun（node_modules/.bin）もここで見つかる）
 *   4. 使う側が依存に入れた `@oven/bun-<OS>-<CPU>`（オフラインの CI などで、取ってくる代わりに入れておける。
 *      パッケージマネージャーが手元の OS・CPU・libc に合う 1 つだけを入れる）
 *   5. 使う側が自分で入れた npm の `bun` パッケージ（postinstall が走っていれば `bun/bin/bun.exe`、
 *      走っていなければ（pnpm の既定・`--ignore-scripts`）その隣の `@oven/bun-<OS>-<CPU>`）
 * どれも無ければ bin/cli.js が ./fetchBun.js で 1 回だけ取ってきて、手元のキャッシュに置く。
 */
import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { delimiter, dirname, join, resolve } from 'node:path';

/**
 * postinstall が走る前の `bun/bin/bun.exe` は「postinstall が走っていない」と言うだけの
 * 数百バイトのシェルスクリプト。本物の実行ファイルは数十 MB あるので、大きさで見分ける。
 */
export const STUB_MAX_BYTES = 64 * 1024;

/**
 * @typedef {object} Found
 * @property {string} path 実行ファイルのパス
 * @property {'env' | 'self' | 'path' | 'package' | 'cache' | 'download'} source どこで見つけたか（SOROE_DEBUG で出す）
 */

/**
 * @typedef {object} Probe 探すために外の世界へ問い合わせる口（試験では差し替える）
 * @property {Readonly<Record<string, string | undefined>>} env
 * @property {string} platform `process.platform`
 * @property {string} arch `process.arch`
 * @property {() => boolean} isMusl Linux の C ライブラリが musl か
 * @property {string | undefined} selfBun いま動いているのが bun なら、その実行ファイル
 * @property {string | undefined} selfVersion いま動いているのが bun なら、その版
 * @property {(name: string) => string | undefined} which PATH から実行ファイルを探す（見つけたままの絶対パス。無ければ undefined）
 * @property {(command: string) => string | undefined} versionOf `<command> --version` の出力（動かなければ undefined）
 * @property {(from: string, request: string) => string | undefined} resolve `from` から見た require.resolve（無ければ undefined）
 * @property {(path: string) => number | undefined} sizeOf ファイルの大きさ（無ければ undefined）
 */

/**
 * `1.5.0` や `1.5.0-canary.1+abc` を数の組にする。読めなければ undefined。
 *
 * @param {string} text
 * @returns {[number, number, number] | undefined}
 */
export function parseVersion(text) {
  const m = /(\d+)\.(\d+)\.(\d+)/u.exec(text);
  if (!m) return undefined;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/**
 * `version` が `min` 以上か。どちらかが読めなければ false（使わない側に倒す）。
 *
 * @param {string} version
 * @param {string} min
 */
export function atLeast(version, min) {
  const a = parseVersion(version);
  const b = parseVersion(min);
  if (!a || !b) return false;
  // 違っている桁のうち、いちばん大きい桁で決まる
  const at = [0, 1, 2].find((i) => (a[i] ?? 0) !== (b[i] ?? 0));
  return at === undefined || (a[at] ?? 0) > (b[at] ?? 0);
}

/**
 * この OS と CPU で使える `@oven/bun-*` パッケージの名前。先に書いたものから試す。
 * 名前の付け方は `bun` パッケージの install.js と同じ。baseline（AVX2 の無い CPU 向け）は後ろに並べる
 * （./fetchBun.js は AVX2 が無いときだけ baseline を先に取る）。
 *
 * @param {string} platform `process.platform`
 * @param {string} arch `process.arch`
 * @param {boolean} musl Linux の C ライブラリが musl か
 * @returns {string[]}
 */
export function platformPackages(platform, arch, musl) {
  const cpu = { arm64: 'aarch64', x64: 'x64' }[arch];
  const os = {
    darwin: 'darwin',
    linux: 'linux',
    android: 'linux',
    freebsd: 'freebsd',
    win32: 'windows',
  }[platform];
  if (cpu === undefined || os === undefined) return [];
  let abi = '';
  if (platform === 'android') abi = '-android';
  else if (platform === 'linux' && musl) abi = '-musl';
  const name = `@oven/bun-${os}-${cpu}${abi}`;
  return cpu === 'x64' && platform !== 'android' ? [name, `${name}-baseline`] : [name];
}

/**
 * package.json の `engines.bun`（`>=1.5.0`）から下限の版を取り出す。
 *
 * @param {unknown} pkg
 * @returns {string}
 */
export function minBunVersion(pkg) {
  const engines =
    typeof pkg === 'object' && pkg !== null && 'engines' in pkg ? pkg.engines : undefined;
  const range =
    typeof engines === 'object' && engines !== null && 'bun' in engines ? engines.bun : undefined;
  const v = typeof range === 'string' ? parseVersion(range) : undefined;
  return v ? v.join('.') : '0.0.0';
}

/**
 * `base` から見える `@oven/bun-<OS>-<CPU>` の実行ファイル。
 *
 * @param {Probe} probe
 * @param {string} base
 * @returns {string | undefined}
 */
function fromPlatformPackage(probe, base) {
  const exe = probe.platform === 'win32' ? 'bin/bun.exe' : 'bin/bun';
  // oxlint-disable-next-line no-restricted-syntax -- 使える bun が見つかったら、残りのパッケージは解決しない
  for (const name of platformPackages(probe.platform, probe.arch, probe.isMusl())) {
    const manifest = probe.resolve(base, `${name}/package.json`);
    if (manifest === undefined) continue;
    const path = join(dirname(manifest), exe);
    // yarn の PnP で zip の中を指していたら実行できない（ふつうは preferUnplugged で外に出る）
    if (/\.zip[\\/]/u.test(path)) continue;
    if ((probe.sizeOf(path) ?? 0) > STUB_MAX_BYTES) return path;
  }
  return undefined;
}

/**
 * 依存として入った bun の実行ファイルを探す。
 *
 * @param {Probe} probe
 * @param {string} from この場所から解決する（soroe 自身の package.json）
 * @returns {string | undefined}
 */
function fromPackage(probe, from) {
  // 4. 使う側が依存に入れた @oven/bun-*（soroe の隣に置かれる）
  const own = fromPlatformPackage(probe, from);
  if (own !== undefined) return own;
  // 5. 使う側が入れた bun パッケージ
  const bunPkg = probe.resolve(from, 'bun/package.json');
  if (bunPkg === undefined) return undefined;
  // postinstall が走っていれば bin/bun.exe が本物（どの OS でもこの名前）
  const linked = join(dirname(bunPkg), 'bin', 'bun.exe');
  if ((probe.sizeOf(linked) ?? 0) > STUB_MAX_BYTES) return linked;
  // pnpm は bun の optionalDependencies を bun の隣（.pnpm/bun@x/node_modules/@oven/…）に置く
  return fromPlatformPackage(probe, bunPkg);
}

/**
 * @param {Probe} probe
 * @param {{ from: string, minVersion: string }} options
 * @returns {Found | undefined}
 */
export function findBun(probe, { from, minVersion }) {
  const explicit = probe.env['SOROE_BUN'];
  if (explicit !== undefined && explicit !== '') return { path: explicit, source: 'env' };
  // 古い bun（bunx など）で起こされたときは使わず、下の候補を探す
  if (probe.selfBun !== undefined && atLeast(probe.selfVersion ?? '', minVersion))
    return { path: probe.selfBun, source: 'self' };
  const onPath = probe.which('bun');
  if (onPath !== undefined) {
    // pnpm で postinstall が走っていないと node_modules/.bin/bun は「動かない」と言うだけなので、版を聞けない
    const version = probe.versionOf(onPath);
    if (version !== undefined && atLeast(version, minVersion))
      return { path: onPath, source: 'path' };
  }
  const packaged = fromPackage(probe, from);
  if (packaged !== undefined) return { path: packaged, source: 'package' };
  return undefined;
}

/**
 * 本物の外の世界につながった Probe。
 *
 * @param {(command: string, args: string[]) => { status: number | null, stdout: string }} run
 * @returns {Probe}
 */
export function systemProbe(run) {
  return {
    env: process.env,
    platform: process.platform,
    arch: process.arch,
    isMusl: () => {
      if (process.platform !== 'linux') return false;
      // glibc なら Node の診断レポートに版が載る。musl では載らない
      /** @type {{ header?: { glibcVersionRuntime?: string } } | undefined} */
      let report;
      try {
        report = /** @type {typeof report} */ (process.report.getReport());
      } catch {
        report = undefined;
      }
      const header = report?.header;
      if (header !== undefined) return header.glibcVersionRuntime === undefined;
      return existsSync('/etc/alpine-release');
    },
    which: (name) => {
      // Windows では npm の .bin に bun.cmd（シェル経由でしか動かない）も並ぶので、.exe だけを見る
      const file = process.platform === 'win32' ? `${name}.exe` : name;
      // oxlint-disable-next-line no-restricted-syntax -- 見つかったら、PATH の残りのフォルダーは見に行かない
      for (const dir of (process.env['PATH'] ?? '').split(delimiter)) {
        if (dir === '') continue;
        try {
          // リンクの先はたどらない。mise や Volta の shims は本体へのリンクで、呼ばれた名前（bun）で
          // 何を動かすかを決める。実体のパスで起こすと bun ではなく mise が動いてしまう
          const path = resolve(dir, file);
          if (statSync(path).isFile()) return path;
        } catch {
          // このディレクトリには無い
        }
      }
      return undefined;
    },
    selfBun: 'bun' in process.versions ? process.execPath : undefined,
    selfVersion: process.versions.bun,
    versionOf: (command) => {
      try {
        const res = run(command, ['--version']);
        return res.status === 0 ? res.stdout.trim() : undefined;
      } catch {
        return undefined;
      }
    },
    resolve: (from, request) => {
      try {
        return createRequire(from).resolve(request);
      } catch {
        return undefined;
      }
    },
    sizeOf: (path) => {
      try {
        return statSync(path).size;
      } catch {
        return undefined;
      }
    },
  };
}

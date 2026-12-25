// @ts-check
/**
 * bun がどこにも無いとき、bun の実行ファイルを 1 回だけ取ってきて手元のキャッシュに置く（bin/cli.js から呼ばれる）。
 *
 * **なぜ依存（optionalDependencies）に入れないか。** 実行ファイルは圧縮して 80 MB・展開して 150 MB 前後あり、
 * soroe を入れるたびに全員が落とすことになる。setup-bun などで bun がもう居る CI や、bun install で
 * 入れる人には使われないのに、インストールの時間と容量のほとんどを占めていた。そこで bun が見つからない
 * ときだけ、ここで取ってくる。
 *
 * - 取ってくるのは `@oven/bun-<OS>-<CPU>@<版>`。版と sha512 は ./bunDist.json に固定してあり
 *   （`mise run update:bun-dist` で作る）、ハッシュが合わなければ捨てて止まる
 * - 取得は `npm pack` に任せる。.npmrc のレジストリ・プロキシ・認証・CA をそのまま使える
 * - 置き場所は `SOROE_CACHE_DIR`、無ければ OS のキャッシュ置き場の `soroe/`。
 *   プロジェクトをまたいで 1 回で済み、CI ではこのディレクトリをキャッシュすれば 2 回目から落とさない
 */
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

/**
 * @typedef {object} Dist ./bunDist.json の中身
 * @property {string} version
 * @property {Record<string, { integrity: string, unpackedSize: number }>} packages
 */

/**
 * @typedef {object} FetchEnv 外の世界へ問い合わせる口（試験では差し替える）
 * @property {Readonly<Record<string, string | undefined>>} env
 * @property {string} platform `process.platform`
 * @property {string} home ホームディレクトリ
 * @property {(cwd: string, args: string[]) => { status: number | null, stdout: string, stderr: string }} npm `npm <args>` を cwd で動かす
 * @property {(message: string) => void} log 進み具合を標準エラーに出す
 * @property {() => boolean} lacksAvx2 x64 の CPU に AVX2 が無いか（あれば baseline 版を取る。分からなければ false）
 */

/**
 * 取ってきた bun を置くディレクトリ。
 *
 * @param {Readonly<Record<string, string | undefined>>} env
 * @param {string} platform
 * @param {string} home
 * @returns {string}
 */
export function cacheDir(env, platform, home) {
  const own = env['SOROE_CACHE_DIR'];
  if (own !== undefined && own !== '') return own;
  if (platform === 'win32')
    return join(env['LOCALAPPDATA'] ?? join(home, 'AppData', 'Local'), 'soroe');
  if (platform === 'darwin') return join(home, 'Library', 'Caches', 'soroe');
  const xdg = env['XDG_CACHE_HOME'];
  return join(xdg !== undefined && xdg !== '' ? xdg : join(home, '.cache'), 'soroe');
}

/**
 * キャッシュの中の実行ファイルのパス（あるかどうかは見ない）。
 *
 * @param {string} dir cacheDir
 * @param {string} version
 * @param {string} name `@oven/bun-linux-x64` など
 * @param {string} platform
 */
export function cachedPath(dir, version, name, platform) {
  return join(
    dir,
    `bun-${version}`,
    name.replace('@oven/', ''),
    platform === 'win32' ? 'bun.exe' : 'bun',
  );
}

/**
 * npm の tarball（gzip した ustar）から 1 つのファイルを取り出す。
 *
 * @param {Buffer} tgz
 * @param {string} want `package/bin/bun` など
 * @returns {Buffer | undefined}
 */
export function extractFile(tgz, want) {
  const tar = gunzipSync(tgz);
  let offset = 0;
  /** @type {string | undefined} */
  let longName;
  // oxlint-disable-next-line no-restricted-syntax -- 次のエントリーの位置は、前のヘッダーの大きさを読むまで分からない。見つけたら抜ける
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (/** @type {number} */ start, /** @type {number} */ len) =>
      header.toString('utf8', start, start + len).replace(/\0.*$/su, '');
    const size = Number.parseInt(field(124, 12).trim() || '0', 8);
    const type = field(156, 1);
    const prefix = field(345, 155);
    const name = longName ?? (prefix === '' ? field(0, 100) : `${prefix}/${field(0, 100)}`);
    longName = undefined;
    const body = tar.subarray(offset + 512, offset + 512 + size);
    if (type === 'x') {
      // pax の拡張ヘッダー。次のエントリーの長い名前（path=）だけ拾う
      const path = /\d+ path=([^\n]*)\n/u.exec(body.toString('utf8'))?.[1];
      if (path !== undefined) longName = path;
    } else if ((type === '0' || type === '') && name === want) {
      return Buffer.from(body);
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return undefined;
}

/**
 * `sha512-<base64>` の形の integrity と中身が合うか。
 *
 * @param {Buffer} data
 * @param {string} integrity
 */
export function matchesIntegrity(data, integrity) {
  const [algo, expected] = integrity.split('-', 2);
  if (algo !== 'sha512' || expected === undefined) return false;
  return createHash('sha512').update(data).digest('base64') === expected;
}

/**
 * bun を取ってきてキャッシュに置き、そのパスを返す。もう置いてあれば何もしない。
 * 失敗したら理由を書いた Error を投げる（呼ぶ側が案内を足して出す）。
 *
 * @param {FetchEnv} io
 * @param {{ dist: Dist, names: string[] }} options names は findBun.platformPackages の結果（先に書いたものを取る）
 * @returns {import('./findBun.js').Found}
 */
export function fetchBun(io, { dist, names }) {
  // AVX2 の無い x64 では通常版が動かない（bun パッケージの install.js と同じ判断）
  const ordered = io.lacksAvx2()
    ? [...names.filter((n) => n.endsWith('-baseline')), ...names]
    : names;
  const name = ordered.find((n) => n in dist.packages);
  if (name === undefined) throw new Error(`Bun ${dist.version} is not available for this platform`);
  const entry = dist.packages[name];
  const dir = cacheDir(io.env, io.platform, io.home);
  const target = cachedPath(dir, dist.version, name, io.platform);
  if (existsSync(target)) return { path: target, source: 'cache' };

  const mb = Math.round((entry?.unpackedSize ?? 0) / 1e6);
  io.log(
    `soroe: no suitable Bun found, downloading ${name}@${dist.version} (about ${String(mb)} MB unpacked, first run only)`,
  );
  io.log(`  to ${target}`);
  mkdirSync(dir, { recursive: true });
  const work = mkdtempSync(join(dir, '.download-'));
  try {
    const res = io.npm(work, ['pack', `${name}@${dist.version}`, '--silent', '--ignore-scripts']);
    if (res.status !== 0)
      throw new Error(`npm pack ${name}@${dist.version} failed\n${res.stderr.trim()}`);
    const file = res.stdout.trim().split('\n').at(-1) ?? '';
    const tgz = readFileSync(join(work, file));
    if (!matchesIntegrity(tgz, entry?.integrity ?? ''))
      throw new Error(
        `${name}@${dist.version} does not match the hash pinned in soroe, so it was not used`,
      );
    const exe = extractFile(tgz, `package/bin/${io.platform === 'win32' ? 'bun.exe' : 'bun'}`);
    if (exe === undefined)
      throw new Error(`${name}@${dist.version} does not contain the Bun executable`);
    // 書きかけを掴ませないよう、同じディレクトリに書いてから名前を変える
    mkdirSync(join(target, '..'), { recursive: true });
    const partial = join(work, 'bun.partial');
    writeFileSync(partial, exe);
    chmodSync(partial, 0o755);
    renameSync(partial, target);
    return { path: target, source: 'download' };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * ./bunDist.json を読む。
 *
 * @returns {Dist}
 */
export function readDist() {
  return /** @type {Dist} */ (
    JSON.parse(readFileSync(new URL('bunDist.json', import.meta.url), 'utf8'))
  );
}

/**
 * 本物の外の世界につながった FetchEnv。
 *
 * @param {(command: string, args: string[], cwd: string) => { status: number | null, stdout: string, stderr: string }} run
 * @returns {FetchEnv}
 */
export function systemFetchEnv(run) {
  return {
    env: process.env,
    platform: process.platform,
    home: homedir(),
    npm: (cwd, args) => run(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, cwd),
    log: (message) => {
      console.error(message);
    },
    lacksAvx2: () => {
      if (process.arch !== 'x64' || process.platform !== 'linux') return false;
      try {
        const flags = /^flags\s*:(.*)$/mu.exec(readFileSync('/proc/cpuinfo', 'utf8'))?.[1];
        return flags !== undefined && !/\bavx2\b/u.test(flags);
      } catch {
        return false;
      }
    },
  };
}

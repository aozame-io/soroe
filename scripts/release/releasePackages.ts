/**
 * 公開するパッケージ（本体と packages/*）の package.json と、npm のレジストリの読み取り（scripts/release/release.ts から使う）。
 * 依存のパッケージは使わない（release.yml の version・release ジョブは bun install をしない）。
 */
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { missingFiles } from './releaseFiles';

export type Manifest = {
  name: string;
  version: string;
  private: boolean;
  files: string[];
  /** peerDependencies（名前 → 範囲） */
  peers: Record<string, string>;
  /** package.json の中身そのまま（書き戻すとき用） */
  raw: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 値が文字列のものだけを取り出す（オブジェクトでなければ空） */
function stringEntries(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string'),
  );
}

/** package.json の文字列を読む（name・version が無ければ止める） */
function parseManifest(text: string, where: string): Manifest {
  const raw: unknown = JSON.parse(text);
  if (!isRecord(raw) || typeof raw['name'] !== 'string' || typeof raw['version'] !== 'string')
    throw new Error(`${where}: name と version が要る`);
  const files = Array.isArray(raw['files'])
    ? raw['files'].filter((f): f is string => typeof f === 'string')
    : [];
  return {
    name: raw['name'],
    version: raw['version'],
    private: raw['private'] === true,
    files,
    peers: stringEntries(raw['peerDependencies']),
    raw,
  };
}

export async function manifest(dir: string): Promise<Manifest> {
  const path = join(dir, 'package.json');
  return parseManifest(await Bun.file(path).text(), path);
}

/** packages/* のうち、package.json のあるもの */
async function workspaceDirs(): Promise<string[]> {
  const entries = await readdir('packages', { withFileTypes: true });
  const dirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => `packages/${e.name}`)
    .toSorted();
  const there = await Promise.all(dirs.map((dir) => Bun.file(`${dir}/package.json`).exists()));
  return dirs.filter((_dir, i) => there[i] === true);
}

/** 公開するパッケージのディレクトリ。本体（.）を先頭に、packages/* のうち private でないもの */
export async function packages(): Promise<string[]> {
  const dirs = await workspaceDirs();
  const found = await Promise.all(
    dirs.map(async (dir) => {
      const pkg = await manifest(dir);
      return pkg.private ? undefined : dir;
    }),
  );
  return ['.', ...found.filter((d) => d !== undefined)];
}

/**
 * 版を一緒に上げるパッケージ。公開しないもの（private）も入る: 出さなくても、古い版のまま残ると、
 * どれが今の版か分からなくなる。そろっているかの検査（packagesAligned）は公開するものだけを見る
 */
export async function versioned(): Promise<string[]> {
  return ['.', ...(await workspaceDirs())];
}

/** GitHub Actions の注釈つきのエラー（手元ではそのまま読める） */
export function annotate(message: string, file?: string): void {
  console.error(file === undefined ? `::error::${message}` : `::error file=${file}::${message}`);
}

/** 全パッケージが本体と同じ版で、peerDependencies の本体の範囲にその版が入っているか */
export async function packagesAligned(name: string, version: string): Promise<boolean> {
  let ok = true;
  const dirs = await packages();
  const manifests = await Promise.all(dirs.map(async (dir) => ({ dir, pkg: await manifest(dir) })));
  manifests.forEach(({ dir, pkg }) => {
    const { version: current, peers } = pkg;
    if (current !== version) {
      annotate(
        `version を本体と同じ ${version} にする（いま: ${current}）。mise run release:version で一緒に上げる`,
        `${dir}/package.json`,
      );
      ok = false;
    }
    // semver の範囲は、同じ x.y.z のプレリリースを書いていないとプレリリースを含まない（>=0.0.1 は 0.1.0-alpha.1 を含まない）。
    // 外れていると、本体と一緒に入れるときに npm が ERESOLVE で落ちる
    const range = peers[name];
    if (range === undefined || Bun.semver.satisfies(version, range)) return;
    annotate(
      `peerDependencies の ${name}（${range}）に ${version} が入っていない。プレリリースも入る範囲を足す（例: || >=0.1.0-0）`,
      `${dir}/package.json`,
    );
    ok = false;
  });
  return ok;
}

/** 全部のパッケージの files があるか（npm は files に書いたパスが無くても黙って飛ばすため） */
export async function filesPresent(dirs: string[]): Promise<boolean> {
  const missing = await Promise.all(
    dirs.map(async (dir) => {
      const { files } = await manifest(dir);
      const paths = await missingFiles(dir, files);
      return paths.map((path) => ({ dir, path }));
    }),
  );
  missing.flat().forEach(({ dir, path }) => {
    annotate(
      `files の ${path} が無い（生成物なら mise の postinstall で作られるはず）`,
      `${dir}/package.json`,
    );
  });
  return missing.flat().length === 0;
}

const REGISTRY = 'https://registry.npmjs.org';

/** スコープの / は %2f にする */
function encoded(name: string): string {
  return name.replace('/', '%2f');
}

/**
 * レジストリにその版のメタデータを直接引いて、HTTP の状態だけを返す。
 * 200 なら公開済み、404 ならまだ無い（パッケージごと無いときも 404）
 */
export async function registryStatus(dir: string): Promise<number> {
  const { name, version } = await manifest(dir);
  // 公開直後の 404 を CDN に覚えさせない
  const res = await fetch(`${REGISTRY}/${encoded(name)}/${version}`, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  await res.body?.cancel();
  return res.status;
}

/** 今の版が npm にまだ無いパッケージのディレクトリ。あるか無いか分からない応答なら止める */
export async function unpublished(dirs: string[]): Promise<string[]> {
  const status = await Promise.all(dirs.map(registryStatus));
  const odd = status.find((code) => code !== 200 && code !== 404);
  if (odd !== undefined) throw new Error(`npm のレジストリから想定外の応答（${String(odd)}）`);
  return dirs.filter((_, i) => status[i] === 404);
}

/** npm にまだ見えないパッケージ（name@version） */
async function missingFromRegistry(dirs: string[]): Promise<string[]> {
  const status = await Promise.all(dirs.map(registryStatus));
  const missing = dirs.filter((_, i) => status[i] !== 200);
  const names = await Promise.all(missing.map(manifest));
  return names.map(({ name, version }) => `${name}@${version}`);
}

/**
 * 出した版が npm に見えるまで待つ。出した直後は npm が処理中で数分 404 を返す（初めての名前ほど遅い）。
 * 待っても見えなかったものを返す
 */
export async function waitForRegistry(dirs: string[]): Promise<string[]> {
  const tries = Number(process.env['RELEASE_WAIT_TRIES'] ?? '40');
  const seconds = Number(process.env['RELEASE_WAIT_SECONDS'] ?? '15');
  // oxlint-disable-next-line no-restricted-syntax -- 間を空けて見に行く
  for (let attempt = 1; ; attempt += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const missing = await missingFromRegistry(dirs);
    if (missing.length === 0 || attempt > tries) return missing;
    console.log(
      `${missing.join(' ')} はまだ npm に見えない。${String(seconds)} 秒待つ（${String(attempt)} 回目）`,
    );
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(seconds * 1000);
  }
}

/** npm に名前がまだ無いパッケージ。Trusted Publishing では新しい名前を作れないので、先に人が作る */
export async function unregistered(): Promise<string[]> {
  const dirs = await packages();
  const manifests = await Promise.all(dirs.map(manifest));
  const status = await Promise.all(
    manifests.map(async ({ name }) => {
      const res = await fetch(`${REGISTRY}/${encoded(name)}`, {
        method: 'HEAD',
        headers: { 'Cache-Control': 'no-cache' },
      });
      return res.status;
    }),
  );
  return manifests.filter((_, i) => status[i] === 404).map(({ name }) => name);
}

/**
 * npm に出ている本体の版の全部。まだパッケージが無ければ空。
 * 読めないときは止める（空として扱うと、版の進み方の検査が別の答えになる）
 */
export async function publishedVersions(): Promise<string[]> {
  const { name } = await manifest('.');
  const res = await fetch(`${REGISTRY}/${encoded(name)}`, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`${name} の版を npm から読めない（HTTP ${String(res.status)}）`);
  const meta: unknown = await res.json();
  if (!isRecord(meta) || !isRecord(meta['versions']))
    throw new Error(`${name} の版を npm から読めない（versions が無い）`);
  return Object.keys(meta['versions']);
}

/** origin/main の本体の版。origin/main が無ければ undefined */
export async function mainVersion(): Promise<string | undefined> {
  const shown = await Bun.$`git show origin/main:package.json`.quiet().nothrow();
  if (shown.exitCode !== 0) return undefined;
  return parseManifest(shown.stdout.toString(), 'origin/main:package.json').version;
}

/** パッケージの dist-tag（公開パッケージの dist-tag は認証なしで読める） */
export async function distTags(name: string): Promise<Record<string, string>> {
  const res = await fetch(`${REGISTRY}/-/package/${encoded(name)}/dist-tags`);
  if (!res.ok) throw new Error(`${name} の dist-tag を読めない（HTTP ${String(res.status)}）`);
  const tags: unknown = await res.json();
  return stringEntries(tags);
}

/**
 * 公開に使う npm。Trusted Publishing には 11.5.1 以上、dist-tag を寄せるには 11.21.0 以上が要り、ランナーの npm は 10 なので、
 * npx で版を決めて使う（動かす Node はランナーのもの。npm 12 には 22.22.2 以上が要る）。Dependabot はここを読まないので、版は手で上げる
 */
export const NPM = 'npm@12.2.3';

/** ソースに版を書いているパッケージ（ESLint プラグインの meta。JSON の import を避けて直書きしている）も合わせる */
export async function syncSourceVersion(dir: string, next: string): Promise<void> {
  const file = Bun.file(join(dir, 'src/index.js'));
  if (!(await file.exists())) return;
  const text = await file.text();
  const re = /^(export const meta = \{ name: '[^']*', version: ')[^']*'/mu;
  if (re.test(text)) await Bun.write(file, text.replace(re, `$1${next}'`));
}

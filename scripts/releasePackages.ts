/**
 * 公開するパッケージ（本体と packages/*）の package.json と、npm のレジストリの読み取り（scripts/release.ts から使う）。
 * 依存のパッケージは使わない（release.yml の version・release ジョブは bun install をしない）。
 */
import { access, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export type Manifest = {
  name: string;
  version: string;
  private: boolean;
  files: string[];
  /** peerDependencies（名前 → 範囲） */
  peers: Record<string, string>;
  /** npm に出すフォルダ。ふつうは package.json の場所、publishConfig.directory があればそこ（作ってから出すもの） */
  output: string | undefined;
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
    output: stringEntries(raw['publishConfig'])['directory'],
    raw,
  };
}

export async function manifest(dir: string): Promise<Manifest> {
  const path = join(dir, 'package.json');
  return parseManifest(await Bun.file(path).text(), path);
}

/** 公開するパッケージのディレクトリ。本体（.）を先頭に、packages/* のうち private でないものと、作ったフォルダを出すもの */
export async function packages(): Promise<string[]> {
  const entries = await readdir('packages', { withFileTypes: true });
  const names = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .toSorted();
  const found = await Promise.all(
    names.map(async (name) => {
      const dir = `packages/${name}`;
      if (!(await Bun.file(`${dir}/package.json`).exists())) return undefined;
      const pkg = await manifest(dir);
      return pkg.private && pkg.output === undefined ? undefined : dir;
    }),
  );
  return ['.', ...found.filter((d) => d !== undefined)];
}

/** そのパッケージの、npm に出すフォルダ */
export async function publishDir(dir: string): Promise<string> {
  const { output } = await manifest(dir);
  return output === undefined ? dir : join(dir, output);
}

/** ファイルでもディレクトリでも、あれば true */
async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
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
  for (const { dir, pkg } of manifests) {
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
    if (range === undefined || Bun.semver.satisfies(version, range)) continue;
    annotate(
      `peerDependencies の ${name}（${range}）に ${version} が入っていない。プレリリースも入る範囲を足す（例: || >=0.1.0-0）`,
      `${dir}/package.json`,
    );
    ok = false;
  }
  return ok;
}

/** files に書いた 1 つに当たるファイルがあるか。まとめて書いたもの（*.ts）は、1 つでも当たればよい */
async function matches(dir: string, path: string): Promise<boolean> {
  if (!/[*?{[]/u.test(path)) return exists(join(dir, path));
  const { done } = await new Bun.Glob(path).scan({ cwd: dir, dot: true }).next();
  return done !== true;
}

/** 全部のパッケージの files があるか（npm は files に書いたパスが無くても黙って飛ばすため）。外すもの（!）は見ない */
export async function filesPresent(dirs: string[]): Promise<boolean> {
  let ok = true;
  const declared = await Promise.all(
    dirs.map(async (dir) => {
      const { files } = await manifest(dir);
      return Promise.all(
        files
          .filter((path) => !path.startsWith('!'))
          .map(async (path) => ({ dir, path, found: await matches(dir, path) })),
      );
    }),
  );
  for (const { dir, path, found } of declared.flat()) {
    if (found) continue;
    annotate(
      `files の ${path} が無い（生成物なら mise の postinstall で作られるはず）`,
      `${dir}/package.json`,
    );
    ok = false;
  }
  return ok;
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
  for (let attempt = 1; ; attempt += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 間を空けて見に行く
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

/** ソースに版を書いているパッケージ（ESLint プラグインの meta。JSON の import を避けて直書きしている）も合わせる */
export async function syncSourceVersion(dir: string, next: string): Promise<void> {
  const file = Bun.file(join(dir, 'src/index.js'));
  if (!(await file.exists())) return;
  const text = await file.text();
  const re = /^(export const meta = \{ name: '[^']*', version: ')[^']*'/mu;
  if (re.test(text)) await Bun.write(file, text.replace(re, `$1${next}'`));
}

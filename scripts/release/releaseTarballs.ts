/**
 * 受け取った tarball（scripts/release/packTarball.ts が作る）を、npm に出す前に確かめる。scripts/release/release.ts の publish から使う。
 *
 * 依存やビルドのコードを動かすジョブには公開の権限（id-token）を渡さず、tarball だけを渡す（.github/workflows/release.yml）。
 * 公開するジョブは tarball を信じず、開いて、自分で取り出したソースと比べる。そろっていれば、**開いたフォルダーから
 * npm に包み直させて**出す。受け取った tarball をそのまま出すと、読む道具ごとの違いをつかれる（npm は一番上の
 * フォルダーの名前を捨てるので、`zz/package.json` を後ろに足すと、そちらが使われる）。
 *
 * 比べられないのはビルドで作るもの（GENERATED）だけ。作り直すには、依存とビルドを動かすことになる。
 * 依存のパッケージは使わない（公開するジョブは bun install をしない）。
 */
import { mkdtemp, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import { isRecord, publishManifest, TYPES_DIR, type Json } from './publishManifest';

/** pack が tarball を置き、publish が読むフォルダ（release.yml はここを成果物として渡す） */
export const TARBALLS = 'release-tarballs';

/** ソースに無く、ビルドで作るもの（型の宣言と、同梱するライブラリ） */
const GENERATED = [`${TYPES_DIR}/`, 'vendor/'];

/** npm pack が付けるファイル名（@soroe/addon-mdx の 0.1.0 → soroe-addon-mdx-0.1.0.tgz） */
export function tarballName(name: string, version: string): string {
  return `${name.replace(/^@/u, '').replaceAll('/', '-')}-${version}.tgz`;
}

/**
 * tarball の package.json（`packed`）の、ソースの package.json（`raw`）から作れるものと違う項目。
 * `scripts` や依存を足されたものを出さないため。`imports` は、どの別名に宣言があるかがビルドで決まるので、
 * `types` を足す前の形で比べる
 */
export function changedFields(raw: Json, packed: Json): string[] {
  const expected = publishManifest(raw, () => true);
  const keys = new Set([...Object.keys(expected), ...Object.keys(packed)]);
  return [...keys].filter((key) =>
    key === 'imports'
      ? !sameImports(raw[key], packed[key])
      : !Bun.deepEquals(expected[key], packed[key], true),
  );
}

/** 別名ごとに、ソースのままか、`types` を足した形のどちらか */
function sameImports(raw: unknown, packed: unknown): boolean {
  if (!isRecord(raw) || !isRecord(packed)) return raw === packed;
  if (!Bun.deepEquals(Object.keys(raw), Object.keys(packed))) return false;
  const { imports } = publishManifest({ imports: raw }, () => true);
  const typed = isRecord(imports) ? imports : {};
  return Object.entries(packed).every(
    ([key, value]) =>
      Bun.deepEquals(value, raw[key], true) || Bun.deepEquals(value, typed[key], true),
  );
}

/** 開いたパッケージの中の、ソースと違うファイル。ソースに無くてよいのは、ビルドで作るものだけ */
async function changedFiles(dir: string, unpacked: string): Promise<string[]> {
  const entries = await readdir(unpacked, { recursive: true, withFileTypes: true });
  const checked = await Promise.all(
    entries.map(async (entry) => {
      const file = join(entry.parentPath, entry.name);
      const path = relative(unpacked, file).replaceAll('\\', '/');
      if (entry.isDirectory() || path === 'package.json') return undefined;
      if (GENERATED.some((folder) => path.startsWith(folder))) return undefined;
      const source = await readFile(join(dir, path)).catch(() => undefined);
      return source?.equals(await readFile(file)) === true ? undefined : path;
    }),
  );
  return checked.filter((path) => path !== undefined);
}

/** tarball を開き、出してよいパッケージのフォルダーを返す。ソースと合わなければ止める */
async function unpackChecked(dir: string, from: string): Promise<string> {
  const raw: unknown = await Bun.file(join(dir, 'package.json')).json();
  if (!isRecord(raw)) throw new Error(`${dir}/package.json: オブジェクトではない`);
  const name = String(raw['name']);
  const tarball = join(from, tarballName(name, String(raw['version'])));
  if (!(await Bun.file(tarball).exists())) throw new Error(`${name}: ${tarball} が無い`);
  // リンクなどが 1 つでもあれば開かない（一覧の 1 文字目が種類。- はファイル、d はフォルダー）
  const listed = await Bun.$`tar -tvzf ${tarball}`.quiet().text();
  const odd = listed.split('\n').filter((line) => line !== '' && !/^[-d]/u.test(line));
  if (odd.length > 0)
    throw new Error(`${name}: tarball にファイルでないものがある（${odd.join('・')}）`);
  // リポジトリの外に開く（git と workspaces に巻き込まれないように）。読むのは package/ の下だけ
  const work = await mkdtemp(join(tmpdir(), 'soroe-release-'));
  await Bun.$`tar -xzf ${tarball} -C ${work} package`.quiet();
  const unpacked = join(work, 'package');
  const packed: unknown = await Bun.file(join(unpacked, 'package.json')).json();
  const changed = [
    ...(isRecord(packed) ? changedFields(raw, packed) : ['すべて']).map(
      (field) => `package.json の ${field}`,
    ),
    ...(await changedFiles(dir, unpacked)),
  ];
  if (changed.length > 0)
    throw new Error(`${name}: tarball の中身がソースと違う（${changed.join('・')}）`);
  return unpacked;
}

/** 全部の tarball を開いて確かめる。1 つでも合わなければ止める */
export function checkedPackages(
  dirs: readonly string[],
  from: string,
): Promise<{ dir: string; unpacked: string }[]> {
  return Promise.all(dirs.map(async (dir) => ({ dir, unpacked: await unpackChecked(dir, from) })));
}

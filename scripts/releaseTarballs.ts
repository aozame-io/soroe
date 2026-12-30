/**
 * 受け取った tarball（scripts/packTarball.ts が作る）を、npm に出す前に確かめる。scripts/release.ts の publish から使う。
 *
 * 依存やビルドのコードを動かすジョブには公開の権限（id-token）を渡さず、tarball だけを渡す（.github/workflows/release.yml）。
 * 公開するジョブは、tarball の package.json を、自分で取り出したソースから作れるものと比べる。ファイルの中身までは
 * 比べられない（作り直すには、依存とビルドを動かすことになる）。
 * 依存のパッケージは使わない（公開するジョブは bun install をしない）。
 */
import { join, resolve } from 'node:path';

import { isRecord, publishManifest, type Json } from './publishManifest';

/** pack が tarball を置き、publish が読むフォルダ（release.yml はここを成果物として渡す） */
export const TARBALLS = 'release-tarballs';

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

/** 出してよい tarball の場所。package.json がソースと合わなければ止める */
async function checkedTarball(dir: string, from: string): Promise<string> {
  const raw: unknown = await Bun.file(join(dir, 'package.json')).json();
  if (!isRecord(raw)) throw new Error(`${dir}/package.json: オブジェクトではない`);
  const name = String(raw['name']);
  const path = resolve(join(from, tarballName(name, String(raw['version']))));
  if (!(await Bun.file(path).exists())) throw new Error(`${name}: ${path} が無い`);
  const packed: unknown = await Bun.$`tar -xzOf ${path} package/package.json`.quiet().json();
  const changed = isRecord(packed) ? changedFields(raw, packed) : ['package.json'];
  if (changed.length > 0)
    throw new Error(`${name}: tarball の ${changed.join('・')} が、ソースの package.json と違う`);
  return path;
}

/** 全部の tarball を確かめる。1 つでも合わなければ止める */
export function checkedTarballs(
  dirs: readonly string[],
  from: string,
): Promise<{ dir: string; tarball: string }[]> {
  return Promise.all(dirs.map(async (dir) => ({ dir, tarball: await checkedTarball(dir, from) })));
}

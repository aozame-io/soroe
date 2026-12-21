/**
 * 公開するパッケージ（本体と packages/*）の package.json と、npm のレジストリの読み取り（scripts/release.ts から使う）。
 * 依存のパッケージは使わない（release.yml の version・release ジョブは bun install をしない）。
 */
import { access, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { newest } from './releaseVersion';

export type Manifest = {
  name: string;
  version: string;
  private: boolean;
  files: string[];
  /** package.json の中身そのまま（書き戻すとき用） */
  raw: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** package.json の文字列を読む（name・version が無ければ止める） */
export function parseManifest(text: string, where: string): Manifest {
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
    raw,
  };
}

export async function manifest(dir: string): Promise<Manifest> {
  const path = join(dir, 'package.json');
  return parseManifest(await Bun.file(path).text(), path);
}

/** 公開するパッケージのディレクトリ。本体（.）を先頭に、packages/* のうち private でないもの */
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
      return pkg.private ? undefined : dir;
    }),
  );
  return ['.', ...found.filter((d) => d !== undefined)];
}

/** ファイルでもディレクトリでも、あれば true */
export async function exists(path: string): Promise<boolean> {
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
export async function missingFromRegistry(): Promise<string[]> {
  const dirs = await packages();
  const status = await Promise.all(dirs.map(registryStatus));
  const missing = dirs.filter((_, i) => status[i] !== 200);
  const names = await Promise.all(missing.map(manifest));
  return names.map(({ name, version }) => `${name}@${version}`);
}

/** npm に出ている本体の版のうち一番新しいもの。まだ 1 つも無い（読めない）ときは undefined */
export async function latestPublished(): Promise<string | undefined> {
  const { name } = await manifest('.');
  try {
    const res = await fetch(`${REGISTRY}/${encoded(name)}`);
    if (!res.ok) return undefined;
    const meta: unknown = await res.json();
    const versions = isRecord(meta) && isRecord(meta['versions']) ? meta['versions'] : {};
    return newest(Object.keys(versions));
  } catch {
    return undefined;
  }
}

/** パッケージの dist-tag（公開パッケージの dist-tag は認証なしで読める） */
export async function distTags(name: string): Promise<Record<string, string>> {
  const res = await fetch(`${REGISTRY}/-/package/${encoded(name)}/dist-tags`);
  if (!res.ok) throw new Error(`${name} の dist-tag を読めない（HTTP ${String(res.status)}）`);
  const tags: unknown = await res.json();
  if (!isRecord(tags)) return {};
  return Object.fromEntries(
    Object.entries(tags).filter((e): e is [string, string] => typeof e[1] === 'string'),
  );
}

/** ソースに版を書いているパッケージ（ESLint プラグインの meta。JSON の import を避けて直書きしている）も合わせる */
export async function syncSourceVersion(dir: string, next: string): Promise<void> {
  const file = Bun.file(join(dir, 'src/index.js'));
  if (!(await file.exists())) return;
  const text = await file.text();
  const re = /^(export const meta = \{ name: '[^']*', version: ')[^']*'/mu;
  if (re.test(text)) await Bun.write(file, text.replace(re, `$1${next}'`));
}

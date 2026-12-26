/**
 * 公開するのと同じ形の tarball を作る（tests/install.ts と tests/types.ts）。公開は npm がするので、ここも npm で包む。
 * リポジトリの package.json をそのまま `npm pack` すると、公開のときに書き換える所（scripts/publishManifest.ts）が抜けたものを試すことになる。
 */
import { basename, join, resolve } from 'node:path';

import { entries, withPublishManifest } from '../scripts/publishManifest';
import { manifest } from '../scripts/releasePackages';

// --ignore-scripts: 念のため（パッケージにライフサイクルスクリプトは置かない）
async function npmPack(dir: string, work: string): Promise<string> {
  const out = await Bun.$`npm pack --ignore-scripts --silent --pack-destination ${work}`
    .cwd(dir)
    .text();
  return join(work, out.trim());
}

/**
 * パッケージ 1 つの tarball を `work` に作り、その場所を返す。
 * - 作ったフォルダを出すもの（`publishConfig.directory`。ui・icons）は、pack.ts で `work` の下に作ってから
 * - ソースを出すものは、型の宣言を指す package.json で（先に scripts/declarations.ts の declarations() を呼んでおく）
 */
export async function packed(dir: string, work: string): Promise<string> {
  const { raw, output } = await manifest(dir);
  if (output !== undefined) {
    const built = join(work, 'dist', basename(dir));
    await Bun.$`bun ${resolve(dir, 'pack.ts')} ${built}`.quiet();
    return npmPack(built, work);
  }
  if (entries(raw).length === 0) return npmPack(dir, work);
  return withPublishManifest(dir, () => npmPack(dir, work));
}

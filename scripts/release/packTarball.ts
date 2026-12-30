/**
 * 公開する tarball を作る。Release（scripts/release/release.ts の pack）と、公開する形を試すテスト（tests/checks/install.ts・tests/checks/types.ts・
 * tests/checks/budget.ts）が、同じこれを使う。リポジトリの package.json をそのまま `npm pack` すると、公開のときに書き換える所
 * （scripts/release/publishManifest.ts）が抜けたものになる。
 */
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { withPublishManifest } from './publishManifest';
import { manifest, NPM } from './releasePackages';
import { tarballName } from './releaseTarballs';

/** パッケージ 1 つの tarball を `out` に作り、その場所を返す（先に scripts/release/declarations.ts で型の宣言を作っておく） */
export async function packTarball(dir: string, out: string): Promise<string> {
  const to = resolve(out);
  await mkdir(to, { recursive: true });
  const { name, version } = await manifest(dir);
  // --ignore-scripts: 包む途中でライフサイクルスクリプトを走らせない
  await withPublishManifest(dir, async () => {
    await Bun.$`npx --yes ${NPM} pack --ignore-scripts --silent --pack-destination ${to}`
      .cwd(dir)
      .quiet();
  });
  return join(to, tarballName(name, version));
}

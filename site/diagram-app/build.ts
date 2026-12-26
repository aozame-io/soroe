/** 図のエディターのアプリがあった場所に、Meguri への案内を置く（scripts/siteChannels.ts が呼ぶ） */
import { cp } from 'node:fs/promises';
import { join } from 'node:path';

export async function buildDiagramNotice(outdir: string): Promise<void> {
  await cp(join(import.meta.dir, 'index.html'), join(outdir, 'index.html'));
  // sw.js という名前は変えない。インストール済みのアプリが、この名前で新しい版を見に来る
  await Bun.build({
    entrypoints: [join(import.meta.dir, 'sw.ts')],
    outdir,
    target: 'browser',
    minify: true,
  });
}

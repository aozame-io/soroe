/** サイトに載せる例のカタログ（site/meta.ts の DEMOS）を、サイトの `demo/` に作る。scripts/site.ts と guide.ts が呼ぶ。 */
import { cp, exists } from 'node:fs/promises';
import { join } from 'node:path';

import { CATALOG_DIR } from '../site/gallery';
import { linkJapaneseFont } from '../site/japaneseFont';
import { BASE, DEMO_DIR, DEMOS, SITE } from '../site/meta';
import { buildReviewedShowcase } from './reviewedShowcase';

/** `channel` はチャンネルのパス（`beta/`）。サイトの直下なら空 */
export async function buildDemos(root: string, dist: string, channel: string): Promise<void> {
  const base = BASE + channel;
  // oxlint-disable-next-line no-restricted-syntax -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる
  for (const [name, dir] of Object.entries(DEMOS)) {
    const out = join(dist, DEMO_DIR, name);
    let folders = [out];
    /* oxlint-disable no-await-in-loop -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる */
    if (name === 'showcase') {
      // 画像を撮る時間がかかるので、公開するとき（siteChannels.ts）だけ
      const isPublished = process.env['SITE_VERSION'] !== undefined;
      const url = `${SITE}${channel}${DEMO_DIR}/${name}/`;
      folders = await buildReviewedShowcase(root, out, { url: isPublished ? url : '' });
    } else await Bun.$`bun src/cli.ts build --cwd ${dir} -o ${out}`.cwd(root);
    // oxlint-disable-next-line no-restricted-syntax -- 同上
    for (const catalog of folders) await linkJapaneseFont(catalog, base);
    /* oxlint-enable no-await-in-loop */
  }
  // ギャラリーの公開プロジェクトのカタログ。公開するときは siteChannels.ts がサイトの直下に 1 つだけ置くので、手元で見るときだけ入れる
  const catalogs = join(root, 'site/.vitepress', CATALOG_DIR);
  if (process.env['SITE_VERSION'] === undefined && (await exists(catalogs))) {
    await cp(catalogs, join(dist, CATALOG_DIR), { recursive: true });
  }
}

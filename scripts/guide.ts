/**
 * Najimu の仕組み（@najimu/docs）で作るガイドを site/.guide/dist に作る（`mise run guide:build`）。
 * 公開しているのは、まだ VitePress のほう（scripts/site.ts）。
 *
 * - `--no-demos`: 例のカタログを作らない
 * - `--link-demos`: 作る代わりに、公開中の main のカタログへ送る（PR のプレビュー。scripts/prPreview.ts）
 *
 * 切れたリンク、目次に無いページは @najimu/docs が、訳と原文の食い違いはこのスクリプトが落とす。
 */
import { join, resolve } from 'node:path';

import { buildGuide } from '../site/guide/build';
import { DEMO_DIR, DEMOS, SITE } from '../site/meta';
import { headingProblems, inspectTranslations } from './docsTranslations';
import { buildDemos } from './siteDemos';

const root = resolve(import.meta.dir, '..');

function stopOn(found: readonly string[]): void {
  if (found.length === 0) return;
  console.error(found.join('\n'));
  process.exit(1);
}

const { problems, notices, current } = await inspectTranslations();
stopOn(problems);
notices.forEach((notice) => {
  console.warn(notice);
});

const { out, channel, pages } = await buildGuide(root);
stopOn(await headingProblems(current, out));
console.log(`${String(pages.size)} ページを ${out} に作った`);
if (process.argv.includes('--link-demos')) {
  await Promise.all(
    Object.keys(DEMOS).map((name) => {
      const to = `${SITE}main/${DEMO_DIR}/${name}/`;
      // 開くストーリーは `?` の後ろにあるので、それも渡す
      const page = `<!doctype html><meta charset="utf-8"><title>${name}</title><script>location.replace(${JSON.stringify(to)}+location.search)</script><a href="${to}">${name}</a>\n`;
      return Bun.write(join(out, DEMO_DIR, name, 'index.html'), page);
    }),
  );
} else if (!process.argv.includes('--no-demos')) await buildDemos(root, out, channel.path);

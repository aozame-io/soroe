/**
 * 公開するサイト（ドキュメントと例のカタログ）を site/.out/dist に作る（`mise run site:build`）。
 * main に入ると .github/workflows/site.yml がこれを GitHub Pages に出す。
 *
 * - `--no-demos`: 例のカタログを作らない
 * - `--link-demos`: 作る代わりに、公開中の main のカタログへ送る（PR のプレビュー。scripts/site/prPreview.ts）
 *
 * 切れたリンク、見出しの無い `#…` のリンク、目次（docs/README.md）に無いページは @najimu/docs が、例のカタログの一覧
 * （docs/examples.md）の食い違い、訳（docs/ja・docs/zh）と原文の食い違いはこのスクリプトが落とす。
 */
import { join, resolve } from 'node:path';

import { buildGuide } from '../site/guide/build';
import { DEMO_DIR, DEMOS, SITE } from '../site/meta';
import { headingProblems, inspectTranslations } from './docs/docsTranslations';
import { buildDemos } from './site/siteDemos';

const root = resolve(import.meta.dir, '..');

/** docs/examples.md のリンクと、載せるカタログ（site/meta.ts の DEMOS）の食い違い */
async function demoProblems(): Promise<string[]> {
  const examples = await Bun.file(join(root, 'docs/examples.md')).text();
  const linked = new Set(
    examples
      .split(`](${SITE}${DEMO_DIR}/`)
      .slice(1)
      .map((rest) => rest.slice(0, rest.indexOf('/'))),
  );
  return [
    ...Object.keys(DEMOS)
      .filter((name) => !linked.has(name))
      .map((name) => `例のカタログ ${name} へのリンクが docs/examples.md に無い`),
    ...[...linked]
      .filter((name) => !(name in DEMOS))
      .map((name) => `docs/examples.md の ${name} が site/meta.ts の DEMOS に無い`),
  ];
}

function stopOn(found: readonly string[]): void {
  if (found.length === 0) return;
  console.error(found.join('\n'));
  process.exit(1);
}

const { problems, notices, current } = await inspectTranslations();
stopOn([...(await demoProblems()), ...problems]);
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

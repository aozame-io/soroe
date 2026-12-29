/**
 * 公開するサイト（ドキュメントと例のカタログ）を site/.vitepress/dist に作る（`mise run site:build`）。
 * main に入ると .github/workflows/site.yml がこれを GitHub Pages に出す。
 *
 * 切れたリンクは VitePress が、見出しの無い `#…` のリンク、目次（docs/README.md）に無いページ、例のカタログの一覧（docs/examples.md）の
 * 食い違い、訳（docs/ja・docs/zh）と原文の食い違いはこのスクリプトが落とす。
 */
import { cp, exists } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { currentChannel } from '../site/channels';
import { deadAnchors, englishPages, readSidebar } from '../site/docs';
import { CATALOG_DIR } from '../site/gallery';
import { linkJapaneseFont, writeJapaneseFont } from '../site/japaneseFont';
import { LLMS_FILE, llmsText, pageMarkdown } from '../site/llms';
import { ENGLISH, LOCALES, translationOf } from '../site/locales';
import { BASE, DEMO_DIR, DEMOS, SITE } from '../site/meta';
import { writeMeaningSearch } from '../site/search/build';
import { headingProblems, inspectTranslations } from './docsTranslations';
import { buildReviewedShowcase } from './reviewedShowcase';

const root = resolve(import.meta.dir, '..');
const docs = join(root, 'docs');
const dist = join(root, 'site/.vitepress/dist');

async function problems(): Promise<string[]> {
  const sidebar = await readSidebar(docs);
  const listed = new Set(sidebar.flatMap(({ items }) => items.map(({ link }) => link.slice(1))));
  const pages = await englishPages(docs);
  // トップページは、目次に出さない
  const unlisted = pages.filter((page) => !listed.has(page) && page !== 'index.md');

  const examples = await Bun.file(join(docs, 'examples.md')).text();
  const linked = new Set(
    examples
      .split(`](${SITE}${DEMO_DIR}/`)
      .slice(1)
      .map((rest) => rest.slice(0, rest.indexOf('/'))),
  );
  return [
    ...unlisted.map((page) => `docs/${page} が目次（docs/README.md）に無い`),
    ...Object.keys(DEMOS)
      .filter((name) => !linked.has(name))
      .map((name) => `例のカタログ ${name} へのリンクが docs/examples.md に無い`),
    ...[...linked]
      .filter((name) => !(name in DEMOS))
      .map((name) => `docs/examples.md の ${name} が site/meta.ts の DEMOS に無い`),
  ];
}

/** llms.txt と、ページごとの Markdown を、言語ごとに出力に置く。`pages` は docs/ からのパス。AI は HTML よりこちらを読む */
async function writeLlms(
  home: string,
  version: string | undefined,
  pages: readonly string[],
): Promise<void> {
  const lists = [undefined, ...Object.keys(LOCALES)].map(async (code) => {
    const { description } = LOCALES[code ?? ''] ?? ENGLISH;
    const text = llmsText(home, description, await readSidebar(docs, code));
    await Bun.write(join(dist, code ?? '', LLMS_FILE), text);
  });
  const texts = pages.map(async (file) => {
    const markdown = await Bun.file(join(docs, file)).text();
    await Bun.write(join(dist, file), pageMarkdown({ file, markdown, home, version }));
  });
  await Promise.all([...lists, ...texts]);
}

function stopOn(found: readonly string[]): void {
  if (found.length === 0) return;
  console.error(found.join('\n'));
  process.exit(1);
}

const translations = await inspectTranslations();
stopOn([...(await problems()), ...translations.problems]);
translations.notices.forEach((notice) => {
  console.warn(notice);
});

// VitePress が dist を作り直すので、例のカタログは後から入れる
const built = await Bun.$`bunx --bun vitepress build site`.cwd(root).nothrow();
if (built.exitCode !== 0) process.exit(built.exitCode);
const files = await Array.fromAsync(new Bun.Glob('**/*.html').scan({ cwd: dist }));
const html = new Map(
  await Promise.all(
    files.map(async (file) => [file, await Bun.file(join(dist, file)).text()] as const),
  ),
);
const channel = currentChannel(process.env);
const base = BASE + channel.path;
stopOn([...(await headingProblems(translations.current, dist)), ...deadAnchors(html, base)]);
await Promise.all([writeJapaneseFont(root, dist), writeMeaningSearch(html, dist)]);
const pages = files
  .map((file) => file.replaceAll('\\', '/').replace(/\.html$/u, '.md'))
  // トップページは文章ではなく、404 には元の Markdown が無い
  .filter((page) => page !== '404.md' && (translationOf(page)?.source ?? page) !== 'index.md');
await writeLlms(SITE + channel.path, channel.version, pages);
// oxlint-disable-next-line no-restricted-syntax -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる
for (const [name, dir] of Object.entries(DEMOS)) {
  const out = join(dist, DEMO_DIR, name);
  let folders = [out];
  /* oxlint-disable no-await-in-loop -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる */
  if (name === 'showcase') {
    // 画像を撮る時間がかかるので、公開するとき（siteChannels.ts）だけ
    const isPublished = process.env['SITE_VERSION'] !== undefined;
    const url = `${SITE}${channel.path}${DEMO_DIR}/${name}/`;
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

/**
 * 公開するサイト（ドキュメントと例のカタログ）を site/.vitepress/dist に作る（`mise run site:build`）。
 * main に入ると .github/workflows/site.yml がこれを GitHub Pages に出す。
 *
 * 切れたリンクは VitePress が、見出しの無い `#…` のリンク、目次（docs/README.md と docs/ui/README.md）に無いページ、例のカタログの一覧（docs/examples.md）の
 * 食い違い、訳（docs/ja・docs/zh）と原文の食い違いはこのスクリプトが落とす。
 */
import { cp, exists } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { currentChannel } from '../site/channels';
import { deadAnchors, englishPages, readSidebar } from '../site/docs';
import { CATALOG_DIR } from '../site/gallery';
import { linkJapaneseFont, writeJapaneseFont } from '../site/japaneseFont';
import { LLMS_FILE, llmsPages, llmsText } from '../site/llms';
import { ENGLISH } from '../site/locales';
import { BASE, DEMO_DIR, DEMOS, SITE } from '../site/meta';
import { PARTS, partOf } from '../site/parts';
import { buildExamples } from '../site/ui/examples';
import { EXAMPLES_DIR } from '../site/ui/markdown';
import { headingProblems, inspectTranslations } from './docsTranslations';
import { buildReviewedShowcase } from './reviewedShowcase';

const root = resolve(import.meta.dir, '..');
const docs = join(root, 'docs');
const dist = join(root, 'site/.vitepress/dist');

/** 目次に出さないページ。Soroe と Soroe UI のトップページだけ */
const UNLISTED = new Set(PARTS.map((part) => `${part}index.md`));

async function problems(): Promise<string[]> {
  const sidebars = await Promise.all(PARTS.map((part) => readSidebar(docs, part)));
  const listed = new Set(
    sidebars.flat().flatMap(({ items }) => items.map(({ link }) => link.slice(1))),
  );
  const pages = await englishPages(docs);
  const unlisted = pages.filter((page) => !listed.has(page) && !UNLISTED.has(page));

  const examples = await Bun.file(join(docs, 'examples.md')).text();
  const linked = new Set(
    examples
      .split(`](${SITE}${DEMO_DIR}/`)
      .slice(1)
      .map((rest) => rest.slice(0, rest.indexOf('/'))),
  );
  return [
    ...unlisted.map((page) => `docs/${page} が目次（docs/${partOf(page)}README.md）に無い`),
    ...Object.keys(DEMOS)
      .filter((name) => !linked.has(name))
      .map((name) => `例のカタログ ${name} へのリンクが docs/examples.md に無い`),
    ...[...linked]
      .filter((name) => !(name in DEMOS))
      .map((name) => `docs/examples.md の ${name} が site/meta.ts の DEMOS に無い`),
  ];
}

/** llms.txt と、そこから行く Markdown（docs/ のページそのまま）を出力に置く。AI は HTML よりこちらを読む */
async function writeLlms(home: string): Promise<void> {
  const parts = await Promise.all(
    PARTS.map(async (part) => ({
      title: part === '' ? 'Soroe' : 'Soroe UI',
      sections: await readSidebar(docs, part),
    })),
  );
  await Bun.write(join(dist, LLMS_FILE), llmsText(home, ENGLISH.description, parts));
  await Promise.all(
    llmsPages(parts).map((page) => Bun.write(join(dist, page), Bun.file(join(docs, page)))),
  );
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
await buildExamples(
  docs,
  join(dist, EXAMPLES_DIR),
  join(root, 'site/.vitepress/cache/ui-examples'),
);
await writeJapaneseFont(root, dist);
await writeLlms(SITE + channel.path);
// oxlint-disable-next-line no-restricted-syntax -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる
for (const [name, dir] of Object.entries(DEMOS)) {
  const out = join(dist, DEMO_DIR, name);
  let folders = [out];
  /* oxlint-disable no-await-in-loop -- 1 本 1 秒未満。並べると CPU を取り合い、ログも混ざる */
  if (name === 'showcase') {
    // 画像を撮る時間がかかるので、公開するとき（siteChannels.ts）だけ
    const isPublished = process.env['SITE_VERSION'] !== undefined;
    const url = `${SITE}${channel.path}${DEMO_DIR}/${name}/`;
    folders = await buildReviewedShowcase(root, out, isPublished ? url : '');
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

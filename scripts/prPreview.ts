/**
 * PR のプレビューを作る（`mise run site:pr`）。いまのブランチの Soroe でビルドしたショーケースと、分かれる前の Soroe で
 * ビルドしたショーケースを、見くらべられる形に並べる。
 *
 *   bun scripts/prPreview.ts [比べる相手のブランチ。無ければ origin/main]
 *
 * 出力は site/.vitepress/preview。showcase/ がいまのブランチ、before/showcase/ が分かれた所の commit のもので、
 * showcase/?path=/review/ に変わったストーリーの一覧が出る。隣には、ショーケースのサイドバーに並ぶ Vue と Svelte のカタログも置く。
 * site/ を変えた PR では、作り直しているガイド（scripts/guide.ts）も guide/ に入れる。
 * PR では .github/workflows/preview.yml がこれを作り、pages.yml が <サイト>/pr/<番号>/ に出す。
 *
 * サイトのショーケース（scripts/reviewedShowcase.ts）は、比較を試せるように作りものの「前」と比べる。こちらは本物の変更を比べる。
 */
import { cp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { linkJapaneseFont } from '../site/japaneseFont';
import { BASE, DEMOS, PREVIEWS_DIR } from '../site/meta';
import { withTrees } from './worktrees';

const root = resolve(import.meta.dir, '..');
const out = join(root, 'site/.vitepress/preview');
/** ショーケースと、その設定（refs）が `../<名前>` で読むカタログ */
const CATALOGS = ['showcase', 'vue', 'svelte'];

const [target = 'origin/main'] = process.argv.slice(2);
// GitHub が PR と main を合わせた commit では、合わせた main そのものになる
const mergeBase = await Bun.$`git merge-base ${target} HEAD`.cwd(root).text();

/** `tree` の Soroe で、`to` の中に全部のカタログを作る。`args` はショーケースだけに渡す */
async function build(
  tree: string,
  to: string,
  env: Record<string, string | undefined>,
  args: string[] = [],
): Promise<void> {
  await Promise.all(
    CATALOGS.map(async (name) => {
      const catalog = join(to, name);
      await Bun.$`bun src/cli.ts build --cwd ${DEMOS[name]} -o ${catalog} ${name === 'showcase' ? args : []}`
        .cwd(tree)
        .env(env);
      // 書体は公開中の main のものを借りる。前後で同じ字になり、1 つにつき 6 MB 軽い
      await linkJapaneseFont(catalog, `${BASE}main/`);
    }),
  );
}

await rm(out, { recursive: true, force: true });
await build(root, out, process.env, ['--compare', '../before/showcase/', '--review', target]);
await withTrees(async ({ at, env }) => {
  await build(await at(mergeBase.trim()), join(out, 'before'), env);
  // 比べる相手では検索しない。意味で探すモデル（16 MB）を 2 つ置かない
  await rm(join(out, 'before/showcase/soroe-search'), { recursive: true, force: true });
});
// 作り直しているガイドは 70 MB あるので、ガイドの仕組みを変える PR だけに入れる
const { PREVIEW_PR: pr = '0' } = process.env;
const changed = await Bun.$`git diff --name-only ${mergeBase.trim()} HEAD -- site scripts/guide.ts`
  .cwd(root)
  .text();
if (changed !== '') {
  const env = { ...process.env, SITE_PATH: `${PREVIEWS_DIR}/${pr}/guide/`, SITE_VERSION: '' };
  await Bun.$`bun scripts/guide.ts --link-demos`.cwd(root).env(env);
  await cp(join(root, 'site/.guide/dist'), join(out, 'guide'), { recursive: true });
}
// 短いアドレス（<サイト>/pr/<番号>/）でも開けるように
await Bun.write(
  join(out, 'index.html'),
  '<!doctype html><meta charset="utf-8"><title>Preview</title><meta http-equiv="refresh" content="0; url=showcase/"><a href="showcase/">Showcase</a>\n',
);

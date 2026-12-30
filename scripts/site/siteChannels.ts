/**
 * 公開するサイトの全チャンネル（site/channels.ts）を site/.out/channels に作る（`mise run site:channels`）。
 * GitHub Pages は 1 回のデプロイでサイト全体を置き換えるので、毎回全部をそろえる。
 *
 * 版のチャンネルは、そのタグの作業ツリーを別に作り、そのタグの scripts/site.ts でビルドする
 * （いまの main の道具で昔のソースを組み立てない）。site/channels.ts が入る前のタグは載せない。
 */
import { cp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { channelEnv, channels, retiredChannels } from '../../site/channels';
import { CATALOG_DIR, OPEN_SOURCE } from '../../site/gallery';
import { forwardMoved, forwardRetired } from '../../site/moved';
import { withTrees } from './worktrees';

const root = resolve(import.meta.dir, '../..');
const out = join(root, 'site/.out/channels');

const git = Bun.$.cwd(root);

/** そのソースの scripts/site.ts がサイトを置く所。0.1.0-beta.4 までのタグは VitePress で作る */
const distOf = async (dir: string): Promise<string> =>
  (await Bun.file(join(dir, 'site/.vitepress/config.ts')).exists())
    ? 'site/.vitepress/dist'
    : 'site/.out/dist';

/** この仕組みでビルドできる版。タグ v<版> から */
async function buildableVersions(): Promise<string[]> {
  const listed = await git`git tag --list ${'v*'}`.text();
  const tags = listed.split('\n').filter((tag) => tag !== '');
  const checked = await Promise.all(
    tags.map(async (tag) => {
      const { exitCode } = await git`git cat-file -e ${`${tag}:site/channels.ts`}`
        .quiet()
        .nothrow();
      return exitCode === 0 ? [tag.slice(1)] : [];
    }),
  );
  return checked.flat();
}

// ギャラリーのカタログは版に分けず、サイトの直下に 1 つだけ置く。無いままだと、一覧のリンクが切れたサイトを出してしまう
const catalogs = join(root, 'site/.out', CATALOG_DIR);
const built = await Promise.all(
  OPEN_SOURCE.map(({ id }) => Bun.file(join(catalogs, id, 'index.html')).exists()),
);
if (built.includes(false)) {
  console.error('ギャラリーのカタログがそろっていない。先に `mise run site:catalogs` で作る');
  process.exit(1);
}

const versions = await buildableVersions();
const plan = channels(versions);
await rm(out, { recursive: true, force: true });
await withTrees(async ({ at, env }) => {
  /* oxlint-disable no-await-in-loop -- 1 つずつ。どのビルドも同じ dist に書く */
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ。どのビルドも同じ dist に書く
  for (const channel of plan) {
    console.log(`\n■ /${channel.path} ← ${channel.version ?? 'main'}`);
    const dir = channel.version === undefined ? root : await at(`v${channel.version}`);
    await Bun.$`bun scripts/site.ts`.cwd(dir).env({ ...env, ...channelEnv(channel, plan) });
    await cp(join(dir, await distOf(dir)), join(out, channel.path), { recursive: true });
  }
  const paths = plan.map(({ path }) => path);
  const retired = retiredChannels(versions);
  // 先に置く。後だと、直下に置いた Najimu へ送るページまで写す
  await forwardRetired(out, retired, paths);
  const moved = await forwardMoved(out, paths);
  console.log(`\n直下へ送るチャンネル: ${retired.map((path) => `/${path}`).join(' ') || 'なし'}`);
  console.log(
    `Soroe UI のガイドを Najimu へ送るチャンネル: ${moved.map((path) => `/${path}`).join(' ')}`,
  );
  if (OPEN_SOURCE.length > 0) await cp(catalogs, join(out, CATALOG_DIR), { recursive: true });
});

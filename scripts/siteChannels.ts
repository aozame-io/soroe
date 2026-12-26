/**
 * 公開するサイトの全チャンネル（site/channels.ts）を site/.vitepress/channels に作る（`mise run site:channels`）。
 * GitHub Pages は 1 回のデプロイでサイト全体を置き換えるので、毎回全部をそろえる。
 *
 * 版のチャンネルは、そのタグの作業ツリーを別に作り、そのタグの scripts/site.ts でビルドする
 * （いまの main の道具で昔のソースを組み立てない）。site/channels.ts が入る前のタグは載せない。
 */
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { channelEnv, channels } from '../site/channels';
import { CATALOG_DIR, OPEN_SOURCE } from '../site/gallery';
import { NAJIMU } from '../site/meta';

const root = resolve(import.meta.dir, '..');
const out = join(root, 'site/.vitepress/channels');
const DIST = 'site/.vitepress/dist';

const git = Bun.$.cwd(root);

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
const catalogs = join(root, 'site/.vitepress', CATALOG_DIR);
const built = await Promise.all(
  OPEN_SOURCE.map(({ id }) => Bun.file(join(catalogs, id, 'index.html')).exists()),
);
if (built.includes(false)) {
  console.error('ギャラリーのカタログがそろっていない。先に `mise run site:catalogs` で作る');
  process.exit(1);
}

const plan = channels(await buildableVersions());
const work = await mkdtemp(join(tmpdir(), 'soroe-site-'));
const trees = new Map<string, string>();
// bun は mise の shims から起こす。別に作った作業ツリーの mise.toml も読めるように（中身はこのリポジトリのタグ）
const { MISE_TRUSTED_CONFIG_PATHS: trusted } = process.env;
const env = {
  ...process.env,
  MISE_TRUSTED_CONFIG_PATHS: trusted === undefined ? work : `${trusted}:${work}`,
};

/** 版の作業ツリー。依存まで入れて、同じ版を 2 か所に出すときは使い回す */
async function treeOf(version: string): Promise<string> {
  const made = trees.get(version);
  if (made !== undefined) return made;
  const dir = join(work, version);
  await git`git worktree add --detach ${dir} ${`v${version}`}`;
  trees.set(version, dir);
  await Bun.$`bun install --frozen-lockfile && bun scripts/vendor.ts`.cwd(dir).env(env);
  return dir;
}

await rm(out, { recursive: true, force: true });
try {
  /* oxlint-disable no-await-in-loop -- 1 つずつ。どのビルドも同じ dist に書く */
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ。どのビルドも同じ dist に書く
  for (const channel of plan) {
    console.log(`\n■ /${channel.path} ← ${channel.version ?? 'main'}`);
    const dir = channel.version === undefined ? root : await treeOf(channel.version);
    await Bun.$`bun scripts/site.ts`.cwd(dir).env({ ...env, ...channelEnv(channel, plan) });
    await cp(join(dir, DIST), join(out, channel.path), { recursive: true });
  }
  // 出した版のガイドは、版の切り替えから main/ui/ へリンクする（タグから作るので直せない）。main にはもう無いので Najimu へ送る。
  // ui/ のある版がどのチャンネルからも無くなったら消す
  const released = plan.filter(({ version }) => version !== undefined);
  const guides = await Promise.all(
    released.map(({ path }) => Bun.file(join(out, path, 'ui/index.html')).exists()),
  );
  if (guides.includes(true)) {
    await Bun.write(
      join(out, 'main/ui/index.html'),
      `<!doctype html><meta charset="utf-8"><title>Najimu</title><meta http-equiv="refresh" content="0; url=${NAJIMU}"><a href="${NAJIMU}">Najimu</a>\n`,
    );
  }
  if (OPEN_SOURCE.length > 0) await cp(catalogs, join(out, CATALOG_DIR), { recursive: true });
} finally {
  // oxlint-disable-next-line no-restricted-syntax -- `git worktree remove` は同じリポジトリの一覧を書き換えるので、並べない
  for (const dir of trees.values()) await git`git worktree remove --force ${dir}`;
  await rm(work, { recursive: true, force: true });
}

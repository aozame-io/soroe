/**
 * GitHub Pages に出すものをそろえる（.github/workflows/pages.yml）。サイトの全チャンネルと、開いている PR のプレビューを
 * site/.out/pages に置き、PR に書くコメントを GITHUB_OUTPUT の `comments` に出す。
 *
 * Pages は 1 回のデプロイで全体が入れ替わる。サイトとプレビューのどちらが新しくなっても、もう片方は前に作ったもの
 * （artifact）を使って全部をそろえる。サイトが取れなければ落ちて、公開中のものが残る。**プレビューのせいでは落ちない。**
 * 取れた分だけを載せる。
 *
 * PR から来たものは、ファイルとして置くだけで動かさない。
 */
import { appendFile, mkdir, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { GenericSchema, InferOutput } from '#vendor/valibot.js';

import { PREVIEWS_DIR } from '../../site/meta';
import { readBody, readJson } from '../../src/shared/model/read';
import { ChangedStories } from '../../src/shared/options/reviews';
import {
  ArtifactList,
  artifactName,
  CHANNELS,
  comment,
  fitting,
  newest,
  PAGES_LIMIT,
  previewed,
  PullRequestList,
  type Artifact,
  type Preview,
  type PullRequest,
} from './previews';

const root = resolve(import.meta.dir, '../..');
const out = join(root, 'site/.out/pages');
/** プレビューを広げておく所。大きさを見てから、入る分だけを out に移す */
const staged = `${out}-previews`;

const {
  GITHUB_REPOSITORY: repository = 'aozame-io/soroe',
  GITHUB_OUTPUT: output,
  // サイトを作った実行の番号。プレビューだけを入れ替えるときは空で、前に作ったサイトを使う
  SITE_RUN: siteRun = '',
} = process.env;
const api = `repos/${repository}`;

async function ask<const S extends GenericSchema>(model: S, path: string): Promise<InferOutput<S>> {
  const answer = readJson(model, await Bun.$`gh api ${`${api}/${path}`}`.text());
  if (answer === undefined) throw new Error(`GitHub の答えの形が違う: ${path}`);
  return answer;
}

async function artifact(
  name: string,
  branch: string,
  from = 'actions',
): Promise<Artifact | undefined> {
  const { artifacts } = await ask(ArtifactList, `${from}/artifacts?per_page=100&name=${name}`);
  return newest(artifacts, name, branch);
}

/** artifact の中身を `dir` に広げる */
async function unpack(id: number, dir: string): Promise<void> {
  const zip = `${dir}.zip`;
  await mkdir(dir, { recursive: true });
  try {
    await Bun.$`gh api ${`${api}/actions/artifacts/${String(id)}/zip`} > ${zip}`;
    await Bun.$`unzip -q ${zip} -d ${dir}`;
  } finally {
    await rm(zip, { force: true });
  }
}

/** フォルダの中身のバイト数 */
async function sizeOf(dir: string): Promise<number> {
  const listed = await Bun.$`du -sb ${dir}`.text();
  return Number(listed.split('\t')[0]);
}

type Staged = Preview & { dir: string; bytes: number };

async function stage({ number: pr, head }: PullRequest): Promise<Staged[]> {
  const dir = join(staged, String(pr));
  try {
    const found = await artifact(artifactName(pr), head.ref);
    if (found?.workflow_run === undefined || found.workflow_run === null) return [];
    await unpack(found.id, dir);
    // Pages に上げるときにリンクの先が写されるので、この機械のファイルを指すリンクを混ぜられないようにする
    const links = await Bun.$`find ${dir} -type l`.text();
    if (links !== '') throw new Error('シンボリックリンクが入っている');
    if (!(await Bun.file(join(dir, 'index.html')).exists())) throw new Error('index.html が無い');
    return [{ pr, sha: found.workflow_run.head_sha, dir, bytes: await sizeOf(dir) }];
  } catch (error) {
    console.warn(
      `::warning::PR ${String(pr)} のプレビューを取れなかったので載せない: ${String(error)}`,
    );
    return [];
  }
}

/** 載せたプレビューの、PR に書くコメント */
async function addPreviews(): Promise<{ pr: number; body: string }[]> {
  const open = await ask(PullRequestList, 'pulls?state=open&per_page=100');
  const tried = await Promise.all(previewed(open, repository).map(stage));
  const found = tried.flat();
  const taken = fitting(found, PAGES_LIMIT - (await sizeOf(out)));
  if (taken.length < found.length) {
    const left = found.filter((preview) => !taken.includes(preview)).map(({ pr }) => pr);
    console.warn(`::warning::Pages の上限に近いので載せない PR: ${left.join(', ')}`);
  }
  await mkdir(join(out, PREVIEWS_DIR), { recursive: true });
  return Promise.all(
    taken.map(async ({ pr, sha, dir }) => {
      const changed = await readBody(ChangedStories, Bun.file(join(dir, 'showcase/review.json')));
      await rename(dir, join(out, PREVIEWS_DIR, String(pr)));
      console.log(`/${PREVIEWS_DIR}/${String(pr)}/ ← ${sha}`);
      return { pr, body: comment({ pr, sha }, changed) };
    }),
  );
}

const channels = await artifact(
  CHANNELS,
  'main',
  siteRun === '' ? 'actions' : `actions/runs/${siteRun}`,
);
if (channels === undefined)
  throw new Error(`main のサイト（${CHANNELS}）が無い。Site を main で動かす`);
await Promise.all([out, staged].map((dir) => rm(dir, { recursive: true, force: true })));
await unpack(channels.id, out);
// 中身は tar 1 つ（site.yml がまとめる）
const tar = join(out, `${CHANNELS}.tar`);
await Bun.$`tar -xf ${tar} -C ${out}`;
await rm(tar);

let comments: { pr: number; body: string }[] = [];
try {
  comments = await addPreviews();
} catch (error) {
  console.warn(`::warning::プレビュー抜きでサイトを出す: ${String(error)}`);
}
const line = `comments=${JSON.stringify(comments)}\n`;
if (output === undefined) console.log(line);
else await appendFile(output, line);

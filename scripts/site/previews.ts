/**
 * PR ごとのプレビュー（ショーケースのカタログ）。GitHub の API の答えから、サイトに載せるものと、PR に書くコメントを決める。
 * 読み書きは scripts/site/pages.ts がする。
 */
import { boolean, nullable, object, pipe, regex, type InferOutput } from '#vendor/valibot.js';

import { PREVIEWS_DIR, SITE } from '../../site/meta';
import { itemsOf } from '../../src/shared/model/lists';
import { amount, text } from '../../src/shared/model/text';
import type { ChangedStories } from '../../src/shared/options/reviews';

const Id = amount('GitHubId', { min: 1, max: Number.MAX_SAFE_INTEGER, whole: true });
const PullNumber = amount('PullNumber', { min: 1, max: 1_000_000_000, whole: true });
const RepositoryName = text('RepositoryName', { min: 3, max: 200 });
const Branch = text('Branch', { min: 1, max: 1000 });
const Sha = pipe(text('Sha', { min: 40, max: 64 }), regex(/^[\da-f]+$/u));

/** actions/upload-artifact で上げたもの（API の答えのうち、使う所だけ） */
const Artifact = object({
  id: Id,
  name: text('ArtifactName', { min: 1, max: 1000 }),
  expired: boolean(),
  created_at: text('Time', { min: 1, max: 100 }),
  workflow_run: nullable(
    object({ repository_id: Id, head_repository_id: Id, head_branch: Branch, head_sha: Sha }),
  ),
});
export type Artifact = InferOutput<typeof Artifact>;
export const ArtifactList = object({ artifacts: itemsOf(Artifact) });

const PullRequest = object({
  number: PullNumber,
  user: nullable(object({ login: text('Login', { min: 1, max: 200 }) })),
  head: object({ ref: Branch, repo: nullable(object({ full_name: RepositoryName })) }),
});
export type PullRequest = InferOutput<typeof PullRequest>;
export const PullRequestList = itemsOf(PullRequest);

/** 載せるプレビュー */
export type Preview = { pr: number; sha: string };

/** サイトの全チャンネルを入れた artifact。site.yml の build が上げる */
export const CHANNELS = 'site-channels';

/** 1 つで 40 MB ほど。入りきらない分は `fitting` が古いものから外す */
const MOST = 20;

/** GitHub Pages に置けるのは全部で 1 GB まで。超えるとサイトごと出せないので、手前で止める */
export const PAGES_LIMIT = 900 * 1024 * 1024;

/** その PR のプレビューの artifact。preview.yml が同じ名前で上げる */
export const artifactName = (pr: number): string => `pr-preview-${String(pr)}`;

/**
 * 使える artifact のうち一番新しいもの。フォークの PR も同じ名前で上げられるので、このリポジトリの
 * `branch` の実行が上げたものだけを使う。
 */
export function newest(
  artifacts: readonly Artifact[],
  name: string,
  branch: string,
): Artifact | undefined {
  return artifacts
    .filter(
      ({ name: given, expired, workflow_run: run }) =>
        given === name &&
        !expired &&
        run !== null &&
        run.head_repository_id === run.repository_id &&
        run.head_branch === branch,
    )
    .toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
}

/**
 * プレビューを載せる PR。新しいほうから。フォークの PR と、上げたばかりの外のパッケージが入る Dependabot の PR は、
 * サイトと同じ場所で動かさない（preview.yml も作らない）。
 */
export const previewed = (open: readonly PullRequest[], repository: string): PullRequest[] =>
  open
    .filter(
      ({ head, user }) => head.repo?.full_name === repository && user?.login !== 'dependabot[bot]',
    )
    .toSorted((a, b) => b.number - a.number)
    .slice(0, MOST);

/** `room` バイトに収まる分。大きすぎる 1 つは飛ばして、次を見る */
export function fitting<Item extends { bytes: number }>(
  items: readonly Item[],
  room: number,
): Item[] {
  let left = room;
  return items.filter(({ bytes }) => {
    if (bytes > left) return false;
    left -= bytes;
    return true;
  });
}

/** 自分のコメントを見分ける印。pages.yml の comment ジョブも、この印で探す */
export const MARK = '<!-- soroe-pr-preview -->';

const counts = ({ new: added, modified, affected, docs }: ChangedStories): string =>
  `新しいストーリー ${String(added.length)}、変わったかもしれないストーリー ${String(modified.length)}、それを使うストーリー ${String(affected.length)}、ページ ${String(docs.length)}`;

/** PR に書くコメント。同じ commit なら同じ文になるので、書き直しが要るかもこれで分かる */
export function comment({ pr, sha }: Preview, changed: ChangedStories | undefined): string {
  const url = `${SITE}${PREVIEWS_DIR}/${String(pr)}/`;
  const isEmpty =
    changed !== undefined &&
    [changed.new, changed.modified, changed.affected, changed.docs].every(
      (list) => list.length === 0,
    );
  return [
    MARK,
    '### 🔍 プレビュー',
    '',
    `**[この PR のデモを開く](${url}showcase/)** ・ [変更前のデモ](${url}before/showcase/)`,
    '',
    isEmpty
      ? '- デモのストーリーとページに、変わったものはありません。Soroe の画面の変更は、2 つのデモを開いて見くらべてください。'
      : `- [変わったストーリーを見くらべる](${url}showcase/?path=/review/)${changed === undefined ? '' : `（${counts(changed)}）`}`,
    '- どちらのデモも、それぞれの Soroe でビルドしたショーケースです。',
    '',
    `${sha} の時点。push すると数分で更新され、PR を閉じると次にサイトを出すときに消えます。`,
  ].join('\n');
}

/** PR と、その中のコミット・変えたファイルを GitHub から読む。閉じた PR は控えて、次からは読み直さない。 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { AI_AUTHOR, HUMAN_MERGE_LABEL, MAX_PRS, REPO, TESTS } from './config';
import { api, pages, pool } from './github';
import { type Json, list, num, rec, str, time } from './json';
import {
  categoryOf,
  counted,
  itemsOf,
  type Kind,
  kindOf,
  viewpointOf,
  type Weight,
  weightOf,
} from './rules';

type FileRow = { name: string; status: string; additions: number; deletions: number };

/** PR ごとに 2 回 API を呼んで分かること。閉じた PR では変わらないので控える */
type Detail = {
  commits: number;
  firstCommit: number | null;
  shas: string[];
  /** ボットが出したか、コミットの Co-authored-by に AI の名前がある */
  ai: boolean;
  files: FileRow[];
};

export type Pr = Detail & {
  number: number;
  title: string;
  kind: Kind;
  viewpoint: string;
  /** 本文の「変更内容」の箇条書きの数 */
  items: number;
  state: 'merged' | 'open' | 'closed';
  /** 人がマージすると決めている PR か */
  byHuman: boolean;
  created: number;
  merged: number | null;
  mergeSha: string;
  /** 重さに数えるファイルと行（生成物・取り込み・訳を除く） */
  netFiles: number;
  netAdditions: number;
  netDeletions: number;
  weight: Weight;
  /** テスト・計測のファイルも変えたか */
  tests: boolean;
  /** マージの後で最初に出たリリースの時刻 */
  release: number | null;
  /** PR の CI が落ちた回数。CI が走っていなければ null */
  ciFails: number | null;
  /** マージしたコミットで、既定ブランチの CI が落ちたか。走っていなければ null */
  brokeMain: boolean | null;
};

const CACHE_VERSION = 1;

function parseFiles(rows: readonly Json[]): FileRow[] {
  return rows.map((file) => ({
    name: str(file, 'filename') || str(file, 'name'),
    status: str(file, 'status'),
    additions: num(file, 'additions'),
    deletions: num(file, 'deletions'),
  }));
}

function fromCache(value: unknown): Detail | undefined {
  const cached = rec(value);
  if (cached['version'] !== CACHE_VERSION) return undefined;
  return {
    commits: num(cached, 'commits'),
    firstCommit: typeof cached['firstCommit'] === 'number' ? cached['firstCommit'] : null,
    shas: list(cached['shas']).map((sha) => str(sha, 'sha')),
    ai: cached['ai'] === true,
    files: parseFiles(list(cached['files'])),
  };
}

function isAi(pull: Json, commits: readonly Json[]): boolean {
  if (str(rec(pull['user']), 'type') === 'Bot') return true;
  return commits.some((commit) => {
    if (str(rec(commit['author']), 'type') === 'Bot') return true;
    const message = str(rec(commit['commit']), 'message');
    const names = [...message.matchAll(/^co-authored-by:\s*(?<name>[^<\n]*)/gimu)];
    return names.some((match) => AI_AUTHOR.test(match.groups?.['name'] ?? ''));
  });
}

async function readDetail(pull: Json, cacheDir: string): Promise<Detail> {
  const number = String(num(pull, 'number'));
  const file = Bun.file(join(cacheDir, `pr-${number}.json`));
  if (await file.exists()) {
    const cached = fromCache(await file.json());
    if (cached !== undefined) return cached;
  }
  const [commitsRaw, files] = await Promise.all([
    api(`repos/${REPO}/pulls/${number}/commits?per_page=100`),
    pages(`repos/${REPO}/pulls/${number}/files`, undefined, 30),
  ]);
  const commits = list(commitsRaw);
  const dates = commits.flatMap((commit) => {
    const at = time(rec(rec(commit['commit'])['author']), 'date');
    return at === null ? [] : [at];
  });
  const detail: Detail = {
    commits: commits.length,
    firstCommit: dates.length > 0 ? Math.min(...dates) : null,
    shas: commits.map((commit) => str(commit, 'sha').slice(0, 7)),
    ai: isAi(pull, commits),
    files: parseFiles(files),
  };
  if (str(pull, 'state') === 'closed') {
    const shas = detail.shas.map((sha) => ({ sha }));
    await Bun.write(file, JSON.stringify({ version: CACHE_VERSION, ...detail, shas }));
  }
  return detail;
}

function toPr(pull: Json, detail: Detail): Pr {
  const created = time(pull, 'created_at') ?? 0;
  const merged = time(pull, 'merged_at');
  const title = str(pull, 'title');
  const labels = list(pull['labels']).map((label) => str(label, 'name'));
  const net = detail.files.filter(
    (file) => counted(categoryOf(file.name)) && file.additions + file.deletions > 0,
  );
  const netAdditions = net.reduce((s, file) => s + file.additions, 0);
  const netDeletions = net.reduce((s, file) => s + file.deletions, 0);
  const open = str(pull, 'state') === 'open' ? 'open' : 'closed';
  return {
    ...detail,
    // コミットの日付が PR より後のこと（書き直し）があるので、PR を開いた時刻で止める
    firstCommit: detail.firstCommit === null ? null : Math.min(detail.firstCommit, created),
    number: num(pull, 'number'),
    title,
    kind: kindOf(title, labels),
    viewpoint: viewpointOf(title),
    items: itemsOf(str(pull, 'body')),
    state: merged === null ? open : 'merged',
    byHuman: labels.includes(HUMAN_MERGE_LABEL),
    created,
    merged,
    mergeSha: str(pull, 'merge_commit_sha').slice(0, 7),
    netFiles: net.length,
    netAdditions,
    netDeletions,
    weight: weightOf(net.length, netAdditions + netDeletions),
    tests: detail.files.some((file) => categoryOf(file.name) === TESTS),
    release: null,
    ciFails: null,
    brokeMain: null,
  };
}

/** PR を番号の順に。CI とリリースから決まる欄（release・ciFails・brokeMain）は、まだ null */
export async function readPulls(cacheDir: string): Promise<Pr[]> {
  await mkdir(cacheDir, { recursive: true });
  const path = `repos/${REPO}/pulls?state=all&sort=created&direction=desc`;
  const pulls = await pages(path, undefined, Math.ceil(MAX_PRS / 100));
  const details = await pool(pulls, 8, (pull) => readDetail(pull, cacheDir));
  return pulls
    .flatMap((pull, index) => {
      const detail = details[index];
      return detail === undefined ? [] : [toPr(pull, detail)];
    })
    .toSorted((a, b) => a.number - b.number);
}

/** 一発で通った PR か。PR の CI が一度も落ちず、入れた後に既定ブランチも落とさなかった。CI が走っていなければ null */
export function firstPass(pr: Pr): boolean | null {
  if (pr.state !== 'merged' || pr.ciFails === null) return null;
  return pr.ciFails === 0 && pr.brokeMain !== true;
}

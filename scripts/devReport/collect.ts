/** GitHub（と npm、手元のクローン）から集めて、レポートの元にする。 */
import { CI, NPM, REPO, TZ } from './config';
import { api, pages } from './github';
import { type Json, list, num, rec, str, time } from './json';
import { type Pr, readPulls } from './pulls';
import { categoryNames, categoryOf } from './rules';
import { type Bucket, BUCKET_MS, DAY, floor, minutes, pickBucket } from './time';

export type Run = { sha: string; start: number; end: number; conclusion: string };
/** 既定ブランチが赤かった区間。落ちた回の終わりから、次に通った回の終わりまで */
type Red = { from: number; minutes: number | null };
type Size = { category: string; files: number; lines: number };
type Outcome = { label: string; value: number | null };

export type Collected = {
  repo: string;
  branch: string;
  asOf: number;
  bucket: Bucket;
  prs: Pr[];
  mainCi: Run[];
  prCi: Run[];
  red: Red[];
  /** リリースを出した時刻 */
  releases: number[];
  /** 既定ブランチのコミットごとの、Co-authored-by にある AI の名前（無ければ「記載なし」） */
  models: string[];
  /** 今の既定ブランチの大きさ。クローンを渡さなければ空 */
  size: Size[];
  /** 区切りごとの、PR で増えた行の積み上げ（生成物・取り込みを除く） */
  growth: { at: number; lines: number }[];
  outcome: Outcome[];
  notes: string[];
};

async function runs(event: 'push' | 'pull_request', branch: string): Promise<Run[]> {
  const filter = event === 'push' ? `&branch=${encodeURIComponent(branch)}` : '';
  const path = `repos/${REPO}/actions/workflows/${CI}/runs?event=${event}${filter}`;
  const rows = await pages(path, 'workflow_runs', 10);
  return rows
    .map((run) => ({
      sha: str(run, 'head_sha').slice(0, 7),
      start: time(run, 'created_at') ?? 0,
      end: time(run, 'updated_at') ?? 0,
      conclusion: str(run, 'conclusion') || 'in_progress',
    }))
    .toSorted((a, b) => a.start - b.start);
}

function redSpans(mainCi: readonly Run[]): Red[] {
  const out: Red[] = [];
  let from = null as number | null;
  mainCi.forEach((run) => {
    if (run.conclusion === 'failure') from ??= run.end;
    else if (run.conclusion === 'success' && from !== null && run.end > from) {
      out.push({ from, minutes: minutes(from, run.end) });
      from = null;
    }
  });
  if (from !== null) out.push({ from, minutes: null });
  return out;
}

/** CI とリリースから決まる欄を PR に書く。CI の回は、走ったコミットで PR に結ぶ（ブランチの名前は使い回される） */
function judge(prs: Pr[], mainCi: readonly Run[], prCi: readonly Run[], releases: number[]): void {
  const prOf = new Map(prs.flatMap((pr) => pr.shas.map((sha) => [sha, pr] as const)));
  const decided = (run: Run): boolean =>
    run.conclusion === 'failure' || run.conclusion === 'success';
  prCi.filter(decided).forEach((run) => {
    const pr = prOf.get(run.sha);
    if (pr !== undefined) pr.ciFails = (pr.ciFails ?? 0) + (run.conclusion === 'failure' ? 1 : 0);
  });
  const failed = new Set(mainCi.filter((run) => run.conclusion === 'failure').map((r) => r.sha));
  const ran = new Set(mainCi.filter(decided).map((run) => run.sha));
  prs.forEach((pr) => {
    const { merged } = pr;
    if (merged === null) return;
    if (ran.has(pr.mergeSha)) pr.brokeMain = failed.has(pr.mergeSha);
    pr.release = releases.find((at) => at >= merged) ?? null;
  });
}

async function git(dir: string, args: readonly string[]): Promise<string> {
  const child = Bun.spawn(['git', '-C', dir, ...args], { stdout: 'pipe', stderr: 'pipe' });
  const [out, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
  if (code !== 0) throw new Error(`git ${args.join(' ')} が ${String(code)} で終わった`);
  return out;
}

/** 手元のクローンの HEAD の、種類ごとのファイルと行の数（バイナリは数えない） */
async function sizeOf(clone: string): Promise<Size[]> {
  const size = new Map(categoryNames().map((category) => [category, { files: 0, lines: 0 }]));
  const counts = await git(clone, ['grep', '-I', '-c', '', 'HEAD', '--', '.']);
  counts.split('\n').forEach((line) => {
    const found = /^HEAD:(?<path>.*):(?<count>\d+)$/u.exec(line)?.groups;
    const row = size.get(categoryOf(found?.['path'] ?? ''));
    if (found === undefined || row === undefined) return;
    row.files += 1;
    row.lines += Number(found['count']);
  });
  return [...size].map(([category, row]) => ({ category, files: row.files, lines: row.lines }));
}

function growthOf(prs: readonly Pr[], bucket: Bucket, now: number): Collected['growth'] {
  const merged = prs.flatMap((pr) => (pr.merged === null ? [] : [{ at: pr.merged, pr }]));
  const first = merged.toSorted((a, b) => a.at - b.at)[0];
  if (first === undefined) return [];
  let lines = 0;
  const start = floor(first.at, bucket, TZ);
  const length = Math.max(0, Math.floor((now - start) / BUCKET_MS[bucket]) + 1);
  return Array.from({ length }, (_, i) => {
    const at = start + i * BUCKET_MS[bucket];
    lines += merged
      .filter((row) => row.at >= at && row.at < at + BUCKET_MS[bucket])
      .reduce((sum, { pr }) => sum + pr.netAdditions - pr.netDeletions, 0);
    return { at, lines };
  });
}

function modelOf(commit: Json): string {
  const message = str(rec(commit['commit']), 'message');
  const names = [...message.matchAll(/^co-authored-by:\s*(?<name>[^<\n]*)/gimu)]
    .map((match) => (match.groups?.['name'] ?? '').trim())
    .filter((name) => /claude|copilot|cursor|codex|devin|gemini/iu.test(name));
  // 「Claude」だけの名前は、モデルが分からない
  const named = [...new Set(names.filter((name) => /\s/u.test(name)))].toSorted();
  if (named.length > 0) return named.join(' + ');
  return names[0] === undefined ? '記載なし' : `${names[0]}（モデル名なし）`;
}

const day = (at: number): string => new Date(at).toISOString().slice(0, 10);

async function npmDownloads(created: number, now: number, notes: string[]): Promise<Outcome> {
  const from = Math.max(created - DAY, now - 540 * DAY);
  const label = `${NPM} のダウンロード（npm が数え終えた日まで）`;
  try {
    const url = `https://api.npmjs.org/downloads/range/${day(from)}:${day(now)}/${NPM}`;
    const res = await fetch(url);
    const body: unknown = await res.json();
    const days = list(rec(body)['downloads']);
    return { label, value: days.reduce((s, row) => s + num(row, 'downloads'), 0) };
  } catch (error) {
    notes.push(`npm のダウンロード数は読めなかった: ${String(error).slice(0, 120)}`);
    return { label, value: null };
  }
}

export async function collect(options: {
  cache: string;
  /** 手元のクローン。渡すと、今の行数を数える */
  clone: string | undefined;
}): Promise<Collected> {
  const now = Date.now();
  const notes: string[] = [];
  const repo = rec(await api(`repos/${REPO}`));
  const branch = str(repo, 'default_branch');
  const [prs, mainCi, prCi, releaseRows, issues, commits] = await Promise.all([
    readPulls(options.cache),
    runs('push', branch),
    runs('pull_request', branch),
    pages(`repos/${REPO}/releases`, undefined, 10),
    pages(`repos/${REPO}/issues?state=all`, undefined, 20),
    pages(`repos/${REPO}/commits?sha=${encodeURIComponent(branch)}`, undefined, 30),
  ]);
  const releases = releaseRows
    .flatMap((release) => {
      const at = time(release, 'published_at');
      return at === null || release['draft'] === true ? [] : [at];
    })
    .toSorted((a, b) => a - b);
  judge(prs, mainCi, prCi, releases);
  if (prCi.length >= 1000) notes.push('PR の CI は、GitHub の上限で新しい方から 1,000 回分だけ。');

  const owner = str(rec(repo['owner']), 'login');
  const outside = issues.filter(
    (issue) =>
      issue['pull_request'] === undefined &&
      str(rec(issue['user']), 'login') !== owner &&
      !['OWNER', 'MEMBER', 'COLLABORATOR'].includes(str(issue, 'author_association')),
  );
  const first = prs.length > 0 ? Math.min(...prs.map((pr) => pr.created)) : now;
  const bucket = pickBucket(first, now);
  return {
    repo: REPO,
    branch,
    asOf: now,
    bucket,
    prs,
    mainCi,
    prCi,
    red: redSpans(mainCi),
    releases,
    models: commits.map(modelOf),
    size: options.clone === undefined ? [] : await sizeOf(options.clone),
    growth: growthOf(prs, bucket, now),
    outcome: [
      { label: 'GitHub のスター', value: num(repo, 'stargazers_count') },
      { label: 'フォーク', value: num(repo, 'forks_count') },
      { label: '外からの Issue', value: outside.length },
      await npmDownloads(time(repo, 'created_at') ?? now, now, notes),
    ],
    notes,
  };
}

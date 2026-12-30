/**
 * 正式版を npm に出す前に、その commit を main に入れた PR を人が承認したかを、GitHub の記録で確かめる。ここは決まりだけで、GitHub を読むのは releaseRecords.ts。
 *
 * PR の側の「リリースの承認」と「マージしてよいか」（ci.yml）は、リポジトリの設定（ルールセット・環境・変数）が外れたり、
 * PR が ci.yml を書き換えたりすると、止まらずに通る。出したものは取り消せないので、出す側でも見る。
 * 形は najimu の scripts/release/releaseApproval.ts とそろえている。
 */
type Pull = {
  number: number;
  merged_at: string | null;
  merge_commit_sha: string | null;
  head: { sha: string };
};
type Approval = { state: string; environments: { name: string }[] };

/** GitHub の記録の読み方 */
export type Records = {
  /** その commit に関わる PR */
  pulls: (sha: string) => Promise<Pull[]>;
  /** PR のその commit で動いた実行の番号 */
  runs: (head: string) => Promise<number[]>;
  /** その実行の、環境の承認と却下 */
  approvals: (run: number) => Promise<Approval[]>;
};

/** 正式版の PR のマージを承認する環境（ci.yml の approval） */
const ENVIRONMENT = 'release-approval';

/** `sha` を main に入れた PR が、最後の commit で承認されていれば、その番号。無ければ undefined */
export async function approvedPull(sha: string, github: Records): Promise<number | undefined> {
  const pulls = await github.pulls(sha);
  const pull = pulls.find((p) => p.merged_at !== null && p.merge_commit_sha === sha);
  if (pull === undefined) return undefined;
  const runs = await github.runs(pull.head.sha);
  const approvals = await Promise.all(runs.map(github.approvals));
  const isApproved = approvals
    .flat()
    .some((a) => a.state === 'approved' && a.environments.some(({ name }) => name === ENVIRONMENT));
  return isApproved ? pull.number : undefined;
}

/**
 * 出してよいか。`find` は承認された PR の番号を返す。
 * 試し版は承認が要らないが、記録は同じように読んで、結果をログに出す（読み方が壊れていれば、正式版の前に分かる）
 */
export async function mayPublish(
  version: string,
  find: () => Promise<number | undefined>,
): Promise<boolean> {
  if (version.includes('-')) {
    const found = await find().then(
      (pull) =>
        pull === undefined ? '承認の記録は無い' : `PR #${String(pull)} に承認の記録がある`,
      (error: unknown) => `承認の記録を読めなかった（${String(error)}）`,
    );
    console.log(`${version} は試し版なので、承認は要らない。確かめるだけした結果: ${found}`);
    return true;
  }
  const pull = await find();
  if (pull === undefined) {
    console.error(
      `::error::${version} は正式版なのに、この commit を main に入れた PR に「リリースの承認」の記録が無い。何も出していない（docs/RELEASE.md の「うまくいかないとき」）`,
    );
    return false;
  }
  console.log(`${version} は PR #${String(pull)} で承認されている`);
  return true;
}

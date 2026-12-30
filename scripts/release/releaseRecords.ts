/**
 * 正式版の承認の記録を GitHub から gh で読み、出してよいかを確かめる（scripts/release/release.ts の approved）。決まりは releaseApproval.ts。
 */
import { approvedPull, mayPublish, type Records } from './releaseApproval';
import { manifest, packages, unpublished } from './releasePackages';

/** gh の返事（JSON）。読めなければ、gh の言い分を付けて投げる */
async function gh(...args: string[]): Promise<unknown> {
  const { exitCode, stdout, stderr } = await Bun.$`gh api ${args}`.quiet().nothrow();
  if (exitCode !== 0) throw new Error(`gh api ${args[0] ?? ''}: ${stderr.toString().trim()}`);
  // 依存を入れないジョブで動くので Valibot を使えない
  return JSON.parse(stdout.toString());
}

/* oxlint-disable typescript/no-unsafe-type-assertion -- GitHub の返事の形は決まっている。違う形なら、承認が見つからずに止まる */
/** gh で読む（GH_TOKEN が要る） */
function recordsOf(repo: string): Records {
  const at = `repos/${repo}`;
  return {
    pulls: async (sha) =>
      (await gh(`${at}/commits/${sha}/pulls`)) as Awaited<ReturnType<Records['pulls']>>,
    runs: async (head) =>
      (await gh(
        `${at}/actions/runs?head_sha=${head}&event=pull_request&per_page=100`,
        '--jq',
        '[.workflow_runs[].id]',
      )) as number[],
    approvals: async (run) =>
      (await gh(`${at}/actions/runs/${String(run)}/approvals`)) as Awaited<
        ReturnType<Records['approvals']>
      >,
  };
}
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** 今の版でまだ出ていないパッケージがあれば、RELEASE_SHA を main に入れた PR が承認されているか確かめる */
export async function approved(): Promise<boolean> {
  const { version } = await manifest('.');
  const missing = await unpublished(await packages());
  if (missing.length === 0) {
    console.log(`${version} は全部のパッケージが公開済みなので、承認は見ない`);
    return true;
  }
  const sha = process.env['RELEASE_SHA'] ?? '';
  const repo = process.env['GH_REPO'] ?? '';
  if (sha === '' || repo === '') throw new Error('RELEASE_SHA と GH_REPO が要る');
  return mayPublish(version, () => approvedPull(sha, recordsOf(repo)));
}

/**
 * PR の見た目の差分を、コミットした基準画像なしで出す（CI の stories ジョブ。`mise run test:visual:base`）。
 *
 *   1. base（PR の向き先）の作業ツリーで、base の CLI を使って全ストーリーを撮り、一時フォルダに基準として置く
 *   2. いまの作業ツリーで撮り直して比べる。差分は visual-report/<例>/ に HTML で出る
 *
 * 同じマシン・同じ Chrome で両方を撮るので、OS やフォントの違いによる揺れが入らない。
 * 使い方: bun scripts/visualAgainstBase.ts <base の作業ツリー> [レポートの置き場]
 */
/* oxlint-disable no-await-in-loop -- 例を 1 つずつ撮る（並べると Chrome を取り合い、ログも混ざる） */
import { cp, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const EXAMPLES = ['react', 'hono', 'vanilla', 'tailwind'];

const [baseArg, reportArg = 'visual-report'] = process.argv.slice(2);
if (baseArg === undefined) {
  console.error('base の作業ツリーを渡す');
  process.exit(2);
}
const baseDir = resolve(baseArg);
const reportDir = resolve(reportArg);

async function isDirectory(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}

/** 撮り直して比べる。落ちたら false */
async function shoot(snapshots: string): Promise<boolean> {
  // 依存だけ入れる（prepare の Git フックの導入などは base の作業ツリーでは要らない）
  await Bun.$`bun install --frozen-lockfile --ignore-scripts`.cwd(baseDir);
  // 同梱する依存（vendor/。#vendor で読む）はふだん mise の postinstall が書き出す。base でも書き出す
  // （これが無いと base の CLI が起きず、全部が「新規」になって比べられない）
  if (await Bun.file(join(baseDir, 'scripts/vendor.ts')).exists())
    await Bun.$`bun scripts/vendor.ts`.cwd(baseDir);

  // base は base 自身の CLI で撮る。いまの CLI で base の例を束ねると、レンダラー（いまの node_modules の React）と
  // ストーリー（base の node_modules の React）で React が 2 つになり、フックが動かない。
  // base の CLI に --visual がまだ無いとき（この機能が入る前の base）だけ、いまの src を base に重ねて使う。
  const baseCli = await readFile(join(baseDir, 'src/cli.ts'), 'utf8');
  if (!baseCli.includes('--visual')) {
    await rm(join(baseDir, 'src'), { recursive: true, force: true });
    await cp('src', join(baseDir, 'src'), { recursive: true });
  }

  let ok = true;
  // oxlint-disable-next-line no-restricted-syntax -- 例は 1 つずつ撮る。並べると CPU を取り合って見た目が揺れ、ログの折りたたみも混ざる
  for (const example of EXAMPLES) {
    const cwd = `examples/${example}`;
    const snap = join(snapshots, example);
    if (await isDirectory(join(baseDir, cwd))) {
      // base 側で落ちるストーリーがあっても、撮れたぶんは基準にする（撮れなかったものは PR 側で「新規」になる）
      console.log(`::group::base の ${example} を撮る`);
      const report = join(snapshots, `report-${example}`);
      await Bun.$`bun src/cli.ts test --update --missing write --cwd ${cwd} --snapshots ${snap} --report ${report}`
        .cwd(baseDir)
        .nothrow();
      console.log('::endgroup::');
    }
    // base に無いストーリーは「新規」として載せるだけで落とさない
    const report = join(reportDir, example);
    const pr =
      await Bun.$`bun src/cli.ts test --visual --missing skip --cwd ${cwd} --snapshots ${snap} --report ${report}`.nothrow();
    if (pr.exitCode !== 0) ok = false;
  }
  return ok;
}

const snapshots = await mkdtemp(join(tmpdir(), 'soroe-visual-'));
try {
  process.exitCode = (await shoot(snapshots)) ? 0 : 1;
} finally {
  await rm(snapshots, { recursive: true, force: true });
}

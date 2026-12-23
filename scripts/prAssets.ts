/**
 * PR に貼る画像（画面写真など）を、画像だけを置くブランチ `pr-assets` に上げ、PR に書く Markdown を出す。
 *
 *   bun scripts/prAssets.ts <PR の番号> <画像>...
 *
 * GitHub には、PR の本文やコメントに貼る画像を上げる API が無い。Actions の成果物はログインした人しか開けず、
 * `![]()` でも表示できない。それで、main とつながらないブランチに `<番号>/<ファイル名>` で置き、
 * raw.githubusercontent.com の URL で貼る。URL はコミットの SHA で書くので、後から同じ名前で上げ直しても、
 * 前に貼った画像は変わらない。作業ツリーとインデックスには触らない（別のインデックスで木を作る）。
 *
 * 公開のリポジトリなので、上げる前に画像を見る: 人の名前、手元のパス、鍵が写っていないこと。
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';

export const BRANCH = 'pr-assets';

/** そのまま `![]()` で表示できる形だけ（SVG は raw の URL では画像として出ない） */
const KINDS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

/** 1 枚の上限。画面写真なら足りる。動画や大きい GIF は置かない */
export const MAX_BYTES = 2 * 1024 * 1024;

/** `git+https://github.com/owner/name.git` → `owner/name` */
export function repositorySlug(url: string): string | undefined {
  return /github\.com[/:](?<slug>[^/]+\/[^/]+?)(?:\.git)?$/u.exec(url)?.groups?.['slug'];
}

/** 置く名前。英数字と `.`・`-`・`_` だけにする（URL にそのまま書けるように） */
export function assetName(file: string): string {
  return basename(file).replaceAll(/[^\w.-]+/gu, '-');
}

export type Options = {
  /** git を動かすフォルダー */
  cwd?: string;
  remote?: string;
  /** `owner/name`。無ければ package.json の repository から */
  slug?: string;
};

async function git(cwd: string, args: string[], env: Record<string, string> = {}): Promise<string> {
  const proc = Bun.spawn(['git', ...args], {
    cwd,
    env: { ...process.env, ...env },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) throw new Error(`git ${args.join(' ')}: ${err.trim()}`);
  return out.trim();
}

/** 使えない引数の理由。使えるなら undefined */
export function problem(pr: string | undefined, files: readonly string[]): string | undefined {
  if (pr === undefined || !/^[1-9]\d*$/u.test(pr)) return 'PR の番号を渡す';
  if (files.length === 0) return '画像を 1 枚以上渡す';
  const odd = files.find((file) => !KINDS.has(extname(file).toLowerCase()));
  if (odd !== undefined) return `画像（png・jpg・gif・webp）だけを置ける: ${odd}`;
  const names = files.map(assetName);
  const twice = names.find((name, i) => names.indexOf(name) !== i);
  return twice === undefined ? undefined : `同じ名前になる画像がある: ${twice}`;
}

/** 画像を上げ、貼る Markdown を 1 枚 1 行で返す */
export async function upload(
  pr: string,
  files: readonly string[],
  { cwd = process.cwd(), remote = 'origin', slug }: Options = {},
): Promise<string[]> {
  for (const file of files) {
    const { size } = Bun.file(file);
    if (size === 0) throw new Error(`読めないか、空: ${file}`);
    if (size > MAX_BYTES)
      throw new Error(`大きすぎる（上限 ${String(MAX_BYTES)} バイト）: ${file}`);
  }
  const manifest: unknown = await Bun.file(join(cwd, 'package.json')).json();
  const repo =
    slug ??
    repositorySlug(
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- このリポジトリの package.json（repository.url がある）
      (manifest as { repository: { url: string } }).repository.url,
    );
  if (repo === undefined)
    throw new Error('package.json の repository から GitHub のリポジトリを読めない');

  const work = await mkdtemp(join(tmpdir(), 'soroe-pr-assets-'));
  const env = { GIT_INDEX_FILE: join(work, 'index') };
  try {
    // いまのブランチの先。まだ無ければ、親の無いコミットから始める
    const listed = await git(cwd, ['ls-remote', remote, `refs/heads/${BRANCH}`]);
    const parent = listed.split(/\s/u)[0] ?? '';
    if (parent !== '') {
      await git(cwd, ['fetch', '--quiet', remote, `refs/heads/${BRANCH}`]);
      await git(cwd, ['read-tree', parent], env);
    }
    for (const file of files) {
      // oxlint-disable-next-line no-await-in-loop -- 1 つのインデックスに順に足す
      const blob = await git(cwd, ['hash-object', '-w', file]);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await git(
        cwd,
        ['update-index', '--add', '--cacheinfo', `100644,${blob},${pr}/${assetName(file)}`],
        env,
      );
    }
    const tree = await git(cwd, ['write-tree'], env);
    const commit = await git(cwd, [
      'commit-tree',
      tree,
      ...(parent === '' ? [] : ['-p', parent]),
      '-m',
      `PR ${pr} の画像`,
    ]);
    // 画像だけのコミットなので、コードを見る pre-push のフックは通さない（見るものが無く、main との差も取れない）
    await git(cwd, ['push', '--quiet', '--no-verify', remote, `${commit}:refs/heads/${BRANCH}`]);
    return files.map((file) => {
      const name = assetName(file);
      return `![${name}](https://raw.githubusercontent.com/${repo}/${commit}/${pr}/${name})`;
    });
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

export async function main([pr, ...files]: readonly string[], options?: Options): Promise<number> {
  const wrong = problem(pr, files);
  if (pr === undefined || wrong !== undefined) {
    console.error(`${wrong ?? ''}\n使い方: bun scripts/prAssets.ts <PR の番号> <画像>...`);
    return 2;
  }
  const lines = await upload(pr, files, options);
  console.log(lines.join('\n'));
  return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));

/** ほかの commit のソースを、その commit の道具と依存で組み立てるための作業ツリー */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '../..');
const git = Bun.$.cwd(root);

type Trees = {
  /** `ref` を取り出して、依存まで入れたフォルダ。同じ ref は使い回す */
  at: (ref: string) => Promise<string>;
  /** そのフォルダでコマンドを起こすときの環境変数 */
  env: Record<string, string | undefined>;
};

/** `run` の間だけ使える作業ツリー。終わったら（落ちても）消す */
export async function withTrees(run: (trees: Trees) => Promise<void>): Promise<void> {
  const work = await mkdtemp(join(tmpdir(), 'soroe-trees-'));
  const made = new Map<string, string>();
  // bun は mise の shims から起こす。別に作った作業ツリーの mise.toml も読めるように（中身はこのリポジトリの commit）
  const { MISE_TRUSTED_CONFIG_PATHS: trusted } = process.env;
  const env = {
    ...process.env,
    MISE_TRUSTED_CONFIG_PATHS: trusted === undefined ? work : `${trusted}:${work}`,
  };
  const at = async (ref: string): Promise<string> => {
    const known = made.get(ref);
    if (known !== undefined) return known;
    const dir = join(work, ref);
    await git`git worktree add --detach ${dir} ${ref}`;
    made.set(ref, dir);
    await Bun.$`bun install --frozen-lockfile && bun scripts/vendor.ts`.cwd(dir).env(env);
    return dir;
  };
  try {
    await run({ at, env });
  } finally {
    // oxlint-disable-next-line no-await-in-loop, no-restricted-syntax -- `git worktree remove` は同じリポジトリの一覧を書き換えるので、並べない
    for (const dir of made.values()) await git`git worktree remove --force ${dir}`;
    await rm(work, { recursive: true, force: true });
  }
}

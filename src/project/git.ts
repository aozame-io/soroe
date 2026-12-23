/**
 * The files a git change touches, for `stories changed`: the uncommitted changes (staged,
 * unstaged, untracked), and with a ref, also what this branch committed since it forked from it.
 * Deleted files (and the old names of moved ones) are apart. Paths are relative to the repository root.
 */
export type ChangedFiles = {
  root: string;
  changed: Set<string>;
  new: Set<string>;
  deleted: Set<string>;
};

/** Runs git without its optional locks, so that reading never writes to `.git` (which is watched). */
export async function git(cwd: string, args: string[]): Promise<{ ok: boolean; out: string }> {
  const proc = Bun.spawn(['git', '--no-optional-locks', ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'ignore',
  });
  const [out, code] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);
  return { ok: code === 0, out };
}

const files = (out: string): string[] => out.split('\0').filter(Boolean);

/** The changed files, or a message saying why git could not list them. */
export async function changedFiles(cwd: string, since?: string): Promise<ChangedFiles | string> {
  const top = await git(cwd, ['rev-parse', '--show-toplevel']);
  if (!top.ok) return 'Change detection needs git: this project is not in a git repository.';
  const root = top.out.trim();
  const list = async (args: string[]): Promise<string[]> => {
    const { out } = await git(root, args);
    return files(out);
  };
  const untracked = list(['ls-files', '--others', '--exclude-standard', '-z']);
  if (since !== undefined) {
    const known = since.startsWith('-')
      ? undefined
      : await git(root, ['rev-parse', '--verify', '--quiet', `${since}^{commit}`]);
    if (known?.ok !== true)
      return `\`${since}\` is not a git ref (a branch, tag or commit) in this repository.`;
    const base = await git(root, ['merge-base', since, 'HEAD']);
    if (!base.ok)
      return `\`${since}\` and HEAD have no common commit in this clone. In a shallow clone, fetch more history first: \`git fetch --unshallow\`.`;
    const fork = base.out.trim();
    const [changed, added, deleted, others] = await Promise.all([
      list(['diff', '--name-only', '-z', '--diff-filter=ad', fork]),
      list(['diff', '--name-only', '-z', '--diff-filter=A', fork]),
      list(['diff', '--name-only', '-z', '--diff-filter=D', '--no-renames', fork]),
      untracked,
    ]);
    return {
      root,
      changed: new Set(changed),
      new: new Set([...added, ...others]),
      deleted: new Set(deleted),
    };
  }
  const [staged, unstaged, added, intent, deleted, others] = await Promise.all([
    list(['diff', '--name-only', '-z', '--diff-filter=ad', '--cached']),
    list(['diff', '--name-only', '-z', '--diff-filter=ad']),
    list(['diff', '--name-only', '-z', '--diff-filter=A', '--cached']),
    list(['diff', '--name-only', '-z', '--diff-filter=A']),
    // Staged or not. (Without a commit yet there is no HEAD, and nothing to delete)
    list(['diff', '--name-only', '-z', '--diff-filter=D', '--no-renames', 'HEAD']),
    untracked,
  ]);
  return {
    root,
    changed: new Set([...staged, ...unstaged]),
    new: new Set([...added, ...intent, ...others]),
    deleted: new Set(deleted),
  };
}

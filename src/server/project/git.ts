/**
 * The files a git change touches, for `stories changed`: the uncommitted changes (staged,
 * unstaged, untracked), and with a ref, also what this branch committed since it forked from it.
 * Deleted files (and the old names of moved ones) are apart. Paths are relative to the repository root.
 */
import { realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

export type ChangedFiles = {
  root: string;
  /**
   * The project folder when it is a link straight to a folder inside the repository: no `root`
   * spells both, so the files under `real` are named under `as` ({@link changedPath}).
   */
  linked?: { real: string; as: string } | undefined;
  changed: Set<string>;
  new: Set<string>;
  deleted: Set<string>;
  /** What the files are compared with: a commit, or `HEAD`. */
  base: string;
};

/**
 * The repository root, spelled the way `cwd` is. git names it by its real path, and `cwd` may reach
 * the same folder by another name: through a link, or on Windows by a short name (`RUNNER~1`) or
 * another case. Callers compare the files under it with paths made from `cwd`, as text.
 */
export async function rootSpelledAs(cwd: string, top: string): Promise<string> {
  const [realCwd, realTop] = await Promise.all(
    [cwd, top].map((dir) => realpath(dir).catch(() => dir)),
  );
  const inside = relative(realTop ?? top, realCwd ?? cwd);
  if (inside === '') return cwd;
  if (outside(inside)) return top;
  const tail = sep + inside;
  const same =
    process.platform === 'win32'
      ? cwd.toLowerCase().endsWith(tail.toLowerCase())
      : cwd.endsWith(tail);
  return same ? cwd.slice(0, -tail.length) : top;
}

const outside = (inside: string): boolean => inside.startsWith('..') || isAbsolute(inside);

/** The project folder, when `root` cannot name the files in it the way `cwd` does. */
async function linkedProject(cwd: string, root: string): Promise<ChangedFiles['linked']> {
  const real = await realpath(cwd).catch(() => cwd);
  if (real === cwd || !outside(relative(root, cwd)) || outside(relative(root, real))) {
    return undefined;
  }
  return { real, as: cwd };
}

/** A changed file by its full path, spelled the way the project folder is. */
export function changedPath(files: ChangedFiles, file: string): string {
  const full = resolve(files.root, file);
  if (files.linked === undefined) return full;
  const inside = relative(files.linked.real, full);
  return outside(inside) ? full : join(files.linked.as, inside);
}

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
  const gitRoot = top.out.trim();
  const root = await rootSpelledAs(cwd, gitRoot);
  const linked = await linkedProject(cwd, root);
  const list = async (args: string[]): Promise<string[]> => {
    const { out } = await git(gitRoot, args);
    return files(out);
  };
  const untracked = list(['ls-files', '--others', '--exclude-standard', '-z']);
  if (since !== undefined) {
    const known = since.startsWith('-')
      ? undefined
      : await git(gitRoot, ['rev-parse', '--verify', '--quiet', `${since}^{commit}`]);
    if (known?.ok !== true)
      return `\`${since}\` is not a git ref (a branch, tag or commit) in this repository.`;
    const base = await git(gitRoot, ['merge-base', since, 'HEAD']);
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
      linked,
      changed: new Set(changed),
      new: new Set([...added, ...others]),
      deleted: new Set(deleted),
      base: fork,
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
    linked,
    changed: new Set([...staged, ...unstaged]),
    new: new Set([...added, ...intent, ...others]),
    deleted: new Set(deleted),
    base: 'HEAD',
  };
}

const LINE_END = 10;

/** The files as they were before the change; without those that were not there. */
export async function textsBefore(
  { root, base }: ChangedFiles,
  paths: readonly string[],
): Promise<Map<string, string>> {
  const proc = Bun.spawn(['git', '--no-optional-locks', 'cat-file', '--batch'], {
    cwd: root,
    stdin: new Blob(paths.map((path) => `${base}:${path}\n`)),
    stdout: 'pipe',
    stderr: 'ignore',
  });
  const [out] = await Promise.all([new Response(proc.stdout).bytes(), proc.exited]);
  const texts = new Map<string, string>();
  const decoder = new TextDecoder();
  // Each answer is `<hash> <type> <size>`, a line break, the content and a line break, or `<name> missing`
  let at = 0;
  paths.forEach((path) => {
    const end = out.indexOf(LINE_END, at);
    if (end === -1) return;
    const [, size] = /^[\da-f]+ blob (\d+)$/u.exec(decoder.decode(out.subarray(at, end))) ?? [];
    at = end + 1;
    if (size === undefined) return;
    texts.set(path, decoder.decode(out.subarray(at, at + Number(size))));
    at += Number(size) + 1;
  });
  return texts;
}

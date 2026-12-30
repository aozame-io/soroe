/**
 * A project reached through a link (a linked checkout, a linked node_modules, `/tmp` on macOS), or
 * on Windows by a short name (`RUNNER~1`): the same folder has two spellings. What Soroe writes and
 * compares as text has to use one of them on both sides.
 */
import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, realpath, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { linksFrom } from '../../src/server/build/pageLinks';
import { changedFiles, changedPath, rootSpelledAs } from '../../src/server/project/git';

const made: string[] = [];
afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

/** A folder `real/…` and a link `link` to it, somewhere else in depth. */
async function linked(): Promise<{ real: string; link: string }> {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'soroe-linked-')));
  made.push(base);
  const real = join(base, 'deep/er/repo');
  await mkdir(join(real, 'apps/web/src'), { recursive: true });
  const link = join(base, 'link');
  await symlink(real, link, 'junction');
  return { real, link };
}

async function git(cwd: string, ...args: string[]): Promise<void> {
  const name = ['-c', 'user.name=t', '-c', 'user.email=t@example.com'];
  const proc = Bun.spawn(['git', ...name, ...args], { cwd, stdout: 'ignore', stderr: 'ignore' });
  expect(await proc.exited).toBe(0);
}

test("git's root is spelled the way the project folder is", async () => {
  const { real, link } = await linked();
  expect(await rootSpelledAs(link, real)).toBe(link);
  expect(await rootSpelledAs(join(link, 'apps/web'), real)).toBe(link);
  expect(await rootSpelledAs(join(real, 'apps/web'), real)).toBe(real);
  // a folder that is not in the repository, or does not exist: git's own name stays
  expect(await rootSpelledAs(tmpdir(), real)).toBe(real);
  expect(await rootSpelledAs(join(real, 'nowhere'), real)).toBe(real);
});

test('changed files of a project opened through a link are found under that link', async () => {
  const { real, link } = await linked();
  await Bun.write(join(real, 'apps/web/src/a.ts'), 'export const a = 1;\n');
  await git(real, 'init', '--quiet');
  await git(real, 'add', '--all');
  await git(real, 'commit', '--quiet', '--message', 'first');
  await Bun.write(join(real, 'apps/web/src/a.ts'), 'export const a = 2;\n');
  const project = join(link, 'apps/web');
  const files = await changedFiles(project);
  if (typeof files === 'string') throw new Error(files);
  expect([...files.changed].map((file) => resolve(files.root, file))).toEqual([
    join(project, 'src/a.ts'),
  ]);
});

test('a page links files by paths that hold from where the page really is', async () => {
  const { real, link } = await linked();
  const own = join(real, 'apps/web/src/styles.css');
  await Bun.write(own, 'p{}');
  // the page is written under the link; the bundler reads it from the real folder
  const pageDir = join(link, 'cache/static');
  const [css = '', missing = ''] = await linksFrom(pageDir, [own, join(link, 'not-yet.ts')]);
  expect(resolve(await realpath(pageDir), css)).toBe(own);
  expect(css).toBe('../../apps/web/src/styles.css');
  // a file that is not written yet is named as it was given
  expect(missing).toStartWith('..');
});

test('changed files of a project opened through a link to a folder inside the repository', async () => {
  const { real } = await linked();
  await Bun.write(join(real, 'apps/web/src/a.ts'), 'export const a = 1;\n');
  await Bun.write(join(real, 'shared.ts'), 'export const s = 1;\n');
  await git(real, 'init', '--quiet');
  await git(real, 'add', '--all');
  await git(real, 'commit', '--quiet', '--message', 'first');
  await Bun.write(join(real, 'apps/web/src/a.ts'), 'export const a = 2;\n');
  await Bun.write(join(real, 'shared.ts'), 'export const s = 2;\n');
  // The link points straight at the project: no root spells both names
  const project = join(real, '../../web-link');
  await symlink(join(real, 'apps/web'), project, 'junction');
  const files = await changedFiles(project);
  if (typeof files === 'string') throw new Error(files);
  expect([...files.changed].map((file) => changedPath(files, file)).toSorted()).toEqual(
    [join(project, 'src/a.ts'), join(real, 'shared.ts')].toSorted(),
  );
});

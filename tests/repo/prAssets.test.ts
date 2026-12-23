/** Pictures for pull requests on the picture-only branch (scripts/prAssets.ts). */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  assetName,
  BRANCH,
  main,
  MAX_BYTES,
  problem,
  repositorySlug,
  upload,
} from '../../scripts/prAssets';

const work = await mkdtemp(join(tmpdir(), 'soroe-pr-assets-test-'));
afterAll(() => rm(work, { recursive: true, force: true }));

// a repository with a remote that is a folder, so nothing leaves the machine
const remote = join(work, 'remote.git');
const cwd = join(work, 'clone');
await Bun.$`git init --quiet --bare ${remote}`;
await Bun.$`git init --quiet ${cwd}`;
await Bun.$`git remote add origin ${remote}`.cwd(cwd);
// a runner has no committer of its own
await Bun.$`git config user.name Tester`.cwd(cwd);
await Bun.$`git config user.email tester@example.com`.cwd(cwd);
await Bun.write(
  join(cwd, 'package.json'),
  JSON.stringify({ repository: { url: 'git+https://github.com/owner/name.git' } }),
);
const first = join(work, 'first shot.png');
const second = join(work, 'second.webp');
await Bun.write(first, 'first');
await Bun.write(second, 'second');

/** What git prints for a command in the remote, trimmed. */
const inRemote = async (args: string[]): Promise<string> => {
  const out = await Bun.$`git ${args}`.cwd(remote).text();
  return out.trim();
};

const filesOf = async (): Promise<string[]> => {
  const out = await Bun.$`git ls-tree -r --name-only ${BRANCH}`.cwd(remote).text();
  return out.trim().split('\n');
};

test('names', () => {
  expect(repositorySlug('git+https://github.com/aozame-io/soroe.git')).toBe('aozame-io/soroe');
  expect(repositorySlug('git@github.com:owner/name')).toBe('owner/name');
  expect(repositorySlug('https://example.com/x')).toBeUndefined();
  expect(assetName('/tmp/a b/グリッド before (1).png')).toBe('-before-1-.png');
});

test('what it refuses', () => {
  expect(problem(undefined, [first])).toContain('番号');
  expect(problem('0', [first])).toContain('番号');
  expect(problem('12', [])).toContain('1 枚以上');
  expect(problem('12', ['a.svg'])).toContain('a.svg');
  expect(problem('12', ['x/a.png', 'y/a.png'])).toContain('同じ名前');
  expect(problem('12', [first, second])).toBeUndefined();
});

test('starts the branch, then adds to it, and names pictures by commit', async () => {
  const [line] = await upload('12', [first], { cwd });
  const sha = await inRemote(['rev-parse', BRANCH]);
  expect(line).toBe(
    `![first-shot.png](https://raw.githubusercontent.com/owner/name/${sha}/12/first-shot.png)`,
  );
  expect(await filesOf()).toEqual(['12/first-shot.png']);
  // the branch holds pictures only: its first commit has no parent
  expect(await inRemote(['rev-list', '--count', BRANCH])).toBe('1');

  const lines = await upload('34', [second], { cwd, slug: 'other/repo' });
  expect(lines[0]).toStartWith('![second.webp](https://raw.githubusercontent.com/other/repo/');
  expect(await filesOf()).toEqual(['12/first-shot.png', '34/second.webp']);
  expect(await inRemote(['rev-list', '--count', BRANCH])).toBe('2');
  expect(await inRemote(['show', `${BRANCH}:12/first-shot.png`])).toBe('first');
  // the clone's own index and files are left alone
  const status = await Bun.$`git status --porcelain`.cwd(cwd).text();
  expect(status.trim()).toBe('?? package.json');
});

test('refuses empty and oversized pictures, and a repository it cannot name', async () => {
  const empty = join(work, 'empty.png');
  const big = join(work, 'big.png');
  await Bun.write(big, new Uint8Array(MAX_BYTES + 1));
  await expect(upload('12', [empty], { cwd })).rejects.toThrow('空');
  await expect(upload('12', [big], { cwd })).rejects.toThrow('大きすぎる');
  const odd = join(work, 'odd');
  await Bun.$`git init --quiet ${odd}`;
  await Bun.write(
    join(odd, 'package.json'),
    JSON.stringify({ repository: { url: 'https://example.com/x' } }),
  );
  await expect(upload('12', [first], { cwd: odd })).rejects.toThrow('repository');
  await expect(upload('12', [first], { cwd: odd, slug: 'o/n' })).rejects.toThrow('git ls-remote');
});

test('the command', async () => {
  const log = spyOn(console, 'log').mockImplementation(() => undefined);
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  try {
    expect(await main([])).toBe(2);
    expect(await main(['12', 'a.txt'])).toBe(2);
    expect(error).toHaveBeenCalledTimes(2);
    expect(await main(['56', first, second], { cwd })).toBe(0);
    expect(String(log.mock.calls[0]?.[0]).split('\n')).toHaveLength(2);
  } finally {
    log.mockRestore();
    error.mockRestore();
  }
});

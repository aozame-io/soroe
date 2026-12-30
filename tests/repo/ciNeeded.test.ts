/**
 * Each test job of CI decides by itself whether its tests are needed (.github/actions/needed): on a
 * pull request by what changed, on main by whether the same content already passed on its pull
 * request. A wrong "no" is silent, so this runs the script in a small repository, with a `gh` that
 * answers what GitHub would.
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { chmod, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

type Action = { runs: { steps: { run: string }[] } };
type Artifact = {
  expired: boolean;
  workflow_run: { head_repository_id: number; repository_id: 1 };
};
type Files = Record<string, string>;

const file = join(import.meta.dir, '../../.github/actions/needed/action.yml');
const script =
  (Bun.YAML.parse(await Bun.file(file).text()) as Action).runs.steps[0]?.run ?? 'exit 99';

const OURS: Artifact = {
  expired: false,
  workflow_run: { head_repository_id: 1, repository_id: 1 },
};
const FORK: Artifact = {
  expired: false,
  workflow_run: { head_repository_id: 2, repository_id: 1 },
};
const pkg = (version: string, extra = ''): string => JSON.stringify({ version, extra });

let home = '';
beforeAll(async () => {
  home = await mkdtemp(join(tmpdir(), 'soroe-needed-'));
  // `gh api <path> --jq <filter>`: keeps the path, and filters the answer as gh does
  const gh = join(home, 'bin/gh');
  await Bun.write(
    gh,
    '#!/usr/bin/env bash\necho "$2" >"$ASKED"\n[[ $ANSWER == fail ]] && exit 1\njq "$4" <<<"$ANSWER"\n',
  );
  await chmod(gh, 0o755);
});
afterAll(() => rm(home, { recursive: true, force: true }));

/** What the script decides for a commit that writes `files` on top of a small repository. */
async function decide(
  event: 'pull_request' | 'push',
  tests: string,
  files: Files,
  passed: Artifact[] | 'fail' = [],
): Promise<{ code: number; out: Record<string, string>; asked: string }> {
  const dir = await mkdtemp(join(home, 'repo-'));
  const [output, asked] = [join(dir, '.git/output'), join(dir, '.git/asked')];
  const write = (all: Files): Promise<unknown> =>
    Promise.all(
      Object.entries(all).map(async ([path, text]) => {
        await mkdir(dirname(join(dir, path)), { recursive: true });
        await Bun.write(join(dir, path), text);
      }),
    );
  const commit = (): Promise<unknown> =>
    Bun.$`git add -A && git -c user.name=a -c user.email=a@example.com -c commit.gpgsign=false commit -qm x`
      .cwd(dir)
      .quiet();
  await Bun.$`git init -q`.cwd(dir).quiet();
  await write({ 'package.json': pkg('1.0.0'), 'src/a.ts': '1', 'docs/a.md': '1' });
  await commit();
  await write(files);
  await commit();
  await write({ '.git/output': '', '.git/asked': '' });
  const child = Bun.spawn(['bash', '-e', '-o', 'pipefail', '-c', script], {
    cwd: dir,
    env: {
      ...process.env,
      PATH: `${join(home, 'bin')}:${process.env['PATH'] ?? ''}`,
      GITHUB_EVENT_NAME: event,
      GITHUB_REPOSITORY: 'a/b',
      GITHUB_OUTPUT: output,
      TESTS: tests,
      ASKED: asked,
      ANSWER: passed === 'fail' ? 'fail' : JSON.stringify({ artifacts: passed }),
    },
    stdout: 'ignore',
    stderr: 'ignore',
  });
  const code = await child.exited;
  const [written, path] = await Promise.all([output, asked].map((from) => readFile(from, 'utf8')));
  const lines = (written ?? '').trim().split('\n');
  const tree = await Bun.$`git rev-parse ${'HEAD^{tree}'}`.cwd(dir).text();
  const out = Object.fromEntries(lines.map((line) => line.split('=') as [string, string]));
  if (code === 0) expect(out['tree']).toBe(tree.trim());
  return { code, out, asked: (path ?? '').trim() };
}

async function run(...args: Parameters<typeof decide>): Promise<string | undefined> {
  const { out } = await decide(...args);
  return out['run'];
}

test('a pull request runs the tests that its changes concern', async () => {
  const docs = { 'docs/a.md': '2' };
  expect(await run('pull_request', 'stories', docs)).toBe('true');
  expect(await run('pull_request', 'e2e', docs)).toBe('false');
  expect(await run('pull_request', 'test', docs)).toBe('true');
  expect(await run('pull_request', 'e2e', { 'src/a.ts': '2' })).toBe('true');
  expect(await run('pull_request', 'e2e', { 'src/compile/frameworks/nuxt/a.ts': '2' })).toBe(
    'false',
  );
  expect(await run('pull_request', 'stories', { 'notes.txt': '2' })).toBe('false');
  // What every job is built on
  expect(await run('pull_request', 'e2e', { 'bun.lock': '2' })).toBe('true');
});

test('a pull request never leans on what passed before', async () => {
  const { out, asked } = await decide('pull_request', 'e2e', { 'src/a.ts': '2' }, [OURS]);
  expect(out['run']).toBe('true');
  expect(asked).toBe('');
});

test('main runs everything, unless the same content passed on its pull request', async () => {
  const change = { 'src/a.ts': '2' };
  expect(await run('push', 'e2e', { 'notes.txt': '2' })).toBe('true');
  const { out, asked } = await decide('push', 'e2e', change, [OURS]);
  expect(out['run']).toBe('false');
  // It asks for this very content
  expect(asked).toBe(`repos/a/b/actions/artifacts?name=passed-${out['tree'] ?? ''}`);
});

test('main runs everything when the mark is not to be trusted', async () => {
  const change = { 'src/a.ts': '2' };
  expect(await run('push', 'test', change, 'fail')).toBe('true');
  expect(await run('push', 'test', change, [FORK])).toBe('true');
  expect(await run('push', 'test', change, [{ ...OURS, expired: true }])).toBe('true');
});

test('main runs everything for a new version, and for what its caches are made from', async () => {
  const { out } = await decide('push', 'e2e', { 'package.json': pkg('1.0.1') }, [OURS]);
  expect([out['run'], out['version']]).toEqual(['true', 'changed']);
  const others = ['bun.lock', 'mise.toml', '.github/workflows/ci.yml'];
  expect(
    await Promise.all(others.map((path) => run('push', 'stories', { [path]: '2' }, [OURS]))),
  ).toEqual(others.map(() => 'true'));
  // The same version with another line changed is an ordinary change
  expect(await run('push', 'stories', { 'package.json': pkg('1.0.0', 'x') }, [OURS])).toBe('false');
});

test('it fails, and does not skip, when it cannot tell', async () => {
  const typo = await decide('pull_request', 'typo', { 'src/a.ts': '2' });
  expect(typo.code).not.toBe(0);
  const noVersion = await decide('push', 'e2e', { 'package.json': '{}' }, [OURS]);
  expect(noVersion.code).not.toBe(0);
});

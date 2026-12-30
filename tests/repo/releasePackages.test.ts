/** npm の今の状態と package.json から、何を出すかを決める所（scripts/release/releasePackages.ts）。npm と GitHub には届かせない。 */
import { afterAll, afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';
import { chmod, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  distTags,
  filesPresent,
  packages,
  packagesAligned,
  publishedVersions,
  syncSourceVersion,
  unpublished,
  unregistered,
  versioned,
  waitForRegistry,
} from '../../scripts/release/releasePackages';
import { approved } from '../../scripts/release/releaseRecords';
import { urlOf } from '../support/dom';

const ROOT = process.cwd();
const ENV = { ...process.env };
/** 本体と、公開する 2 つ（a・b）、公開しない 1 つ（site）、package.json の無いフォルダー（empty） */
const VERSION = '1.2.3-beta.1';
const MANIFESTS: Record<string, object> = {
  '.': { name: '@t/main', version: VERSION, files: ['src', '!src/skip'] },
  'packages/a': {
    name: '@t/a',
    version: VERSION,
    peerDependencies: { '@t/main': '>=1.0.0 || >=1.2.3-0' },
  },
  'packages/b': { name: '@t/b', version: VERSION },
  'packages/site': { name: '@t/site', version: VERSION, private: true },
};
const write = async (dir: string, manifest: object | undefined): Promise<void> => {
  await Bun.write(join(dir, 'package.json'), JSON.stringify(manifest));
};

let work = '';
/** npm の返事。アドレスの `https://registry.npmjs.org/` より後ろで引く */
let registry: (path: string) => Response;
const asked: string[] = [];
const fetched = spyOn(globalThis, 'fetch');
const error = spyOn(console, 'error');
const log = spyOn(console, 'log');
const said = (): string => error.mock.calls.join('\n');

beforeAll(async () => {
  work = await mkdtemp(join(tmpdir(), 'soroe-release-'));
  await mkdir(join(work, 'packages/empty'), { recursive: true });
});
beforeEach(async () => {
  process.chdir(work);
  await Promise.all(Object.entries(MANIFESTS).map(async ([dir, json]) => write(dir, json)));
  asked.length = 0;
  registry = () => new Response(null, { status: 404 });
  const answer = async (input: string | URL | Request): Promise<Response> => {
    const [, path = ''] = urlOf(input).split('https://registry.npmjs.org/');
    asked.push(path);
    return registry(path);
  };
  fetched.mockImplementation(Object.assign(answer, { preconnect: () => undefined }));
  error.mockImplementation(() => undefined);
  log.mockImplementation(() => undefined);
});
afterEach(() => {
  process.chdir(ROOT);
  process.env = { ...ENV };
  [fetched, error, log].forEach((spy) => {
    spy.mockReset();
  });
});
afterAll(async () => {
  [fetched, error, log].forEach((spy) => {
    spy.mockRestore();
  });
  await rm(work, { recursive: true, force: true });
});

test('公開するのは private でないものだけで、本体が先。版は private のものも一緒に上げる', async () => {
  expect(await packages()).toEqual(['.', 'packages/a', 'packages/b']);
  expect(await versioned()).toEqual(['.', 'packages/a', 'packages/b', 'packages/site']);
});

test('版がそろっていないか、本体の版が peerDependencies の範囲に無ければ、どこかを挙げて止める', async () => {
  expect(await packagesAligned('@t/main', VERSION)).toBe(true);
  expect(said()).toBe('');

  await write('packages/b', { name: '@t/b', version: '1.2.2' });
  expect(await packagesAligned('@t/main', VERSION)).toBe(false);
  expect(said()).toContain('file=packages/b/package.json');

  await write('packages/b', MANIFESTS['packages/b']);
  // プレリリースは、ふつうの範囲に入らない（npm が ERESOLVE で落ちる）
  const peerDependencies = { '@t/main': '>=1.0.0' };
  await write('packages/a', { name: '@t/a', version: VERSION, peerDependencies });
  error.mockClear();
  expect(await packagesAligned('@t/main', VERSION)).toBe(false);
  expect(said()).toContain('file=packages/a/package.json');
});

test('files に書いたものが無ければ、出す前に止める（npm は黙って飛ばす）', async () => {
  expect(await filesPresent(['.', 'packages/a'])).toBe(false);
  expect(said()).toContain('files の src');
  await Bun.write('src/index.ts', '');
  expect(await filesPresent(['.', 'packages/a'])).toBe(true);
});

test('まだ npm に無い版のパッケージだけを出す。あるか分からない返事なら止める', async () => {
  registry = (path) => new Response(null, { status: path === `@t%2fa/${VERSION}` ? 200 : 404 });
  expect(await unpublished(await packages())).toEqual(['.', 'packages/b']);
  registry = (path) => new Response(null, { status: path.startsWith('@t%2fb') ? 503 : 200 });
  await expect(unpublished(await packages())).rejects.toThrow('503');
});

test('npm に名前がまだ無いパッケージを挙げる', async () => {
  registry = (path) => new Response(null, { status: path === '@t%2fb' ? 404 : 200 });
  expect(await unregistered()).toEqual(['@t/b']);
});

test('出した版が見えるまで待ち、見えないままなら名前を返す', async () => {
  process.env['RELEASE_WAIT_SECONDS'] = '0';
  process.env['RELEASE_WAIT_TRIES'] = '2';
  registry = () => new Response(null, { status: asked.length < 3 ? 404 : 200 });
  expect(await waitForRegistry(['packages/a'])).toEqual([]);
  expect(asked).toHaveLength(3);

  asked.length = 0;
  // 1 つだけ見えても終わらない
  registry = (path) => new Response(null, { status: path.startsWith('@t%2fa') ? 200 : 404 });
  expect(await waitForRegistry(['packages/a', 'packages/b'])).toEqual([`@t/b@${VERSION}`]);
  // 最初の 1 回と、待ってから 2 回
  expect(asked).toHaveLength(6);
});

test('npm に出ている版。まだ無いパッケージは空で、読めない返事は空と間違えない', async () => {
  expect(await publishedVersions()).toEqual([]);
  registry = () => Response.json({ versions: { '1.2.2': {}, '1.2.3-beta.0': {} } });
  expect(await publishedVersions()).toEqual(['1.2.2', '1.2.3-beta.0']);
  registry = () => new Response(null, { status: 500 });
  await expect(publishedVersions()).rejects.toThrow('HTTP 500');
  registry = () => Response.json({ error: 'no' });
  await expect(publishedVersions()).rejects.toThrow('versions が無い');
});

test('dist-tag を読む。読めなければ止める', async () => {
  registry = (path) =>
    path === '-/package/@t%2fa/dist-tags'
      ? Response.json({ latest: '1.2.2', beta: VERSION })
      : new Response(null, { status: 500 });
  expect(await distTags('@t/a')).toEqual({ latest: '1.2.2', beta: VERSION });
  await expect(distTags('@t/b')).rejects.toThrow('HTTP 500');
});

test('ソースに書いた版も上げる。ほかの所の版は変えない', async () => {
  const source = (version: string): string =>
    `export const meta = { name: '@t/a', version: '${version}' };\nexport const old = { version: '0.0.1' };\n`;
  await Bun.write('packages/a/src/index.js', source('1.2.2'));
  await syncSourceVersion('packages/a', '1.2.3');
  expect(await Bun.file('packages/a/src/index.js').text()).toBe(source('1.2.3'));
  // 書いていないパッケージでは何もしない
  await syncSourceVersion('packages/b', '1.2.3');
  expect(await Bun.file('packages/b/src/index.js').exists()).toBe(false);
});

/** GitHub の返事を、アドレスごとに返す `gh` を PATH の先頭に置く。無いアドレスでは、本物と同じく落ちる */
async function fakeGitHub(answers: Record<string, unknown>): Promise<void> {
  const cases = Object.entries(answers).map(
    ([path, json]) => `'api ${path}'*) echo '${JSON.stringify(json)}' ;;`,
  );
  await Bun.write(
    'bin/gh',
    `#!/bin/sh\ncase "$*" in\n${cases.join('\n')}\n*) echo "HTTP 403" >&2; exit 1 ;;\nesac\n`,
  );
  await chmod('bin/gh', 0o755);
  process.env['PATH'] = `${join(work, 'bin')}:${process.env['PATH'] ?? ''}`;
  process.env['GH_REPO'] = 'o/r';
  process.env['RELEASE_SHA'] = 'merged';
}
const pull = {
  number: 7,
  merged_at: '2026-12-30T00:00:00Z',
  merge_commit_sha: 'merged',
  head: { sha: 'head' },
};
const records = {
  'repos/o/r/commits/merged/pulls': [pull],
  'repos/o/r/actions/runs?head_sha=head&event=pull_request': [1, 2],
  'repos/o/r/actions/runs/1/approvals': [],
  'repos/o/r/actions/runs/2/approvals': [
    { state: 'approved', environments: [{ name: 'release-approval' }] },
  ],
};

test('正式版は、GitHub に承認の記録があるときだけ出せる。読めなければ止める', async () => {
  await write('.', { ...MANIFESTS['.'], version: '1.2.3' });
  await fakeGitHub(records);
  expect(await approved()).toBe(true);
  await fakeGitHub({ ...records, 'repos/o/r/actions/runs/2/approvals': [] });
  expect(await approved()).toBe(false);
  await fakeGitHub({});
  await expect(approved()).rejects.toThrow('HTTP 403');
  process.env['RELEASE_SHA'] = '';
  await expect(approved()).rejects.toThrow('RELEASE_SHA');
});

test('全部のパッケージが公開済みなら、承認の記録は見ない', async () => {
  await write('.', { ...MANIFESTS['.'], version: '1.2.3' });
  await fakeGitHub({});
  registry = () => new Response(null, { status: 200 });
  expect(await approved()).toBe(true);
});

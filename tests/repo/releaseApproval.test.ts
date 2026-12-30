import { afterEach, expect, spyOn, test } from 'bun:test';

import { approvedPull, mayPublish, type Records } from '../../scripts/release/releaseApproval';

const pull = {
  number: 7,
  merged_at: '2026-12-30T00:00:00Z',
  merge_commit_sha: 'merged',
  head: { sha: 'head' },
};
const approval = { state: 'approved', environments: [{ name: 'release-approval' }] };

type Pulls = Awaited<ReturnType<Records['pulls']>>;
type Approvals = Awaited<ReturnType<Records['approvals']>>;

/** `merged` を main に入れた PR と、その最後の commit の実行 2 つ（2 つ目に承認の記録がある） */
const github = async (pulls: Pulls, approvals: Approvals) =>
  approvedPull('merged', {
    pulls: async (sha) => (sha === 'merged' ? pulls : []),
    runs: async (head) => (head === 'head' ? [1, 2] : []),
    approvals: async (run) => (run === 2 ? approvals : []),
  });

test('最後の commit で承認された PR なら通す', async () => {
  expect(await github([pull], [approval])).toBe(7);
});

test('承認が無い、却下された、別の環境の承認だけのときは通さない', async () => {
  expect(await github([pull], [])).toBeUndefined();
  expect(await github([pull], [{ ...approval, state: 'rejected' }])).toBeUndefined();
  expect(await github([pull], [{ ...approval, environments: [{ name: 'npm' }] }])).toBeUndefined();
});

test('その commit を main に入れた PR でなければ、承認されていても通さない', async () => {
  expect(await github([], [approval])).toBeUndefined();
  expect(await github([{ ...pull, merged_at: null }], [approval])).toBeUndefined();
  expect(await github([{ ...pull, merge_commit_sha: 'other' }], [approval])).toBeUndefined();
});

const log = spyOn(console, 'log').mockImplementation(() => undefined);
const error = spyOn(console, 'error').mockImplementation(() => undefined);
afterEach(() => {
  log.mockClear();
  error.mockClear();
});

const unreadable = async (): Promise<number | undefined> => {
  throw new Error('HTTP 403');
};

test('正式版は、承認の記録があるときだけ出せる。読めなければ落ちる', async () => {
  expect(await mayPublish('0.1.0', async () => 7)).toBe(true);
  expect(await mayPublish('0.1.0', async () => undefined)).toBe(false);
  expect(error.mock.calls.flat().join('')).toContain('記録が無い');
  await expect(mayPublish('0.1.0', unreadable)).rejects.toThrow('HTTP 403');
});

test('試し版は承認が無くても、記録を読めなくても出せる。結果はログに残す', async () => {
  expect(await mayPublish('0.1.0-rc.1', async () => 7)).toBe(true);
  expect(await mayPublish('0.1.0-rc.1', async () => undefined)).toBe(true);
  expect(await mayPublish('0.1.0-rc.1', unreadable)).toBe(true);
  const lines = log.mock.calls.flat().join('\n');
  expect(lines).toContain('PR #7');
  expect(lines).toContain('記録は無い');
  expect(lines).toContain('HTTP 403');
});

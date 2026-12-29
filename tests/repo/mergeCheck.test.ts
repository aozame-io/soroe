/**
 * The ruleset of main requires one check: 「マージしてよいか」 (.github/workflows/ci.yml, the
 * `mergeable` job). It has to fail by itself when another job failed or was cancelled, because GitHub
 * takes a skipped check for a passed one. This runs its script on the results that GitHub can hand it.
 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

type Job = {
  name: string;
  if?: string;
  needs?: string | string[];
  outputs?: Record<string, string>;
  steps: { id?: string; if?: string; run: string; env: Record<string, string> }[];
};

const file = join(import.meta.dir, '../../.github/workflows/ci.yml');
const { jobs } = Bun.YAML.parse(await Bun.file(file).text()) as { jobs: Record<string, Job> };
const step = jobs['mergeable']?.steps[0];
const table = step?.env['JOBS'] ?? '';

/** Results of an ordinary pull request. */
const PASSED: Record<string, string> = {
  'needs.version.outputs.release': 'false',
  ...Object.fromEntries(
    ['check', 'test', 'stories', 'e2e', 'e2e-webkit', 'version'].map((job) => [
      `needs.${job}.result`,
      'success',
    ]),
  ),
  'needs.approval.result': 'skipped',
};

/** The exit code of the script, with the expressions of its table filled in as GitHub does. */
async function verdict(changed: Record<string, string> = {}): Promise<number> {
  const values = { ...PASSED, ...changed };
  const filled = table.replaceAll(
    /\$\{\{ (?<value>\S+)(?: == '(?<is>\w+)')? \}\}/gu,
    (...found) => {
      const { value, is } = found.at(-1) as { value: string; is?: string };
      const actual = values[value] ?? '';
      return is === undefined ? actual : String(actual === is);
    },
  );
  expect(filled).not.toContain('${{');
  const run = Bun.spawn(['bash', '-e', '-c', step?.run ?? 'exit 99'], {
    env: { ...process.env, JOBS: filled },
    stdout: 'ignore',
    stderr: 'ignore',
  });
  return run.exited;
}

const release = { 'needs.version.outputs.release': 'true' };

test('it waits for every job, and its table has a line for each', () => {
  // The comment on the pull request may fail without stopping it
  const others = Object.keys(jobs)
    .filter((job) => job !== 'mergeable' && job !== 'visual-comment')
    .toSorted();
  expect([jobs['mergeable']?.needs ?? []].flat().toSorted()).toEqual(others);
  const lines = table.trim().split('\n');
  expect(lines.map((line) => line.split(' ')[0] ?? '').toSorted()).toEqual(others);
  lines.forEach((line) => {
    expect(line).toContain(`needs.${line.split(' ')[0]}.result`);
  });
  // Without always(), a failure before it would skip it, and a skipped check passes
  expect(jobs['mergeable']?.if).toContain('always()');
});

test('an ordinary pull request passes', async () => {
  expect(await verdict()).toBe(0);
});

test('any job that failed or was cancelled stops it', async () => {
  const names = Object.keys(PASSED).filter((name) => name.endsWith('.result'));
  const codes = await Promise.all(
    names.flatMap((name) =>
      ['failure', 'cancelled', ''].map((result) => verdict({ [name]: result })),
    ),
  );
  expect(codes).toEqual(codes.map(() => 1));
});

test('a job that was skipped without a reason stops it', async () => {
  const names = Object.keys(PASSED).filter(
    (name) => name.endsWith('.result') && name !== 'needs.approval.result',
  );
  const codes = await Promise.all(names.map((name) => verdict({ [name]: 'skipped' })));
  expect(codes).toEqual(codes.map(() => 1));
});

test('a stable release passes only when it was approved', async () => {
  expect(await verdict({ ...release, 'needs.approval.result': 'success' })).toBe(0);
  // Rejected in the environment, never asked (RELEASE_APPROVAL is not set), cancelled while waiting
  const stopped = await Promise.all(
    ['failure', 'skipped', 'cancelled'].map((result) =>
      verdict({ ...release, 'needs.approval.result': result }),
    ),
  );
  expect(stopped).toEqual([1, 1, 1]);
});

test('a version check that failed is not passed over by the approval that it skips', async () => {
  expect(
    await verdict({ 'needs.version.result': 'failure', 'needs.version.outputs.release': '' }),
  ).toBe(1);
});

test('the mark that lets main skip the tests is left only when every one of them ran', () => {
  // A job that needed no tests also ends in success: its `ran` says so
  const mark = jobs['mergeable']?.steps[1];
  ['test', 'stories', 'e2e', 'e2e-webkit'].forEach((job) => {
    expect(mark?.if).toContain(`needs.${job}.outputs.ran == 'true'`);
    expect(jobs[job]?.outputs?.['ran']).toBe(`$\{{ steps.needed.outputs.run }}`);
    // Every step after the decision, but those that only report, waits for it
    const steps = jobs[job]?.steps ?? [];
    const after = steps.slice(steps.findIndex((s) => s.id === 'needed') + 1);
    expect(after.length).toBeGreaterThan(2);
    expect(
      after.filter(
        (s) => !/steps\.needed\.outputs\.run == 'true'|failure|steps\./u.test(s.if ?? ''),
      ),
    ).toEqual([]);
  });
  expect(mark?.if).not.toContain('always()');
});

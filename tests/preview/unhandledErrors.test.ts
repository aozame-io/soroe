/**
 * `soroe test` fails a story for errors nothing caught, with or without a play function, against a
 * real headless Chrome.
 */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests } from '../../src/server/runner/runner';
import { warmChrome } from '../support/chrome';

warmChrome();

const STORIES = `
export default { title: 'Loose' };
const ignore = { test: { dangerouslyIgnoreUnhandledErrors: true } };
export const Fine = { render: () => '<p>fine</p>' };
export const Rejected = {
  render: () => {
    void Promise.reject(new Error('no stock'));
    return '<p>stock</p>';
  },
};
export const Expected = { ...Rejected, parameters: ignore };
export const Caught = {
  render: () => {
    Promise.reject(new Error('caught')).catch(() => {});
    return '<p>caught</p>';
  },
};
export const Thrown = {
  render: () => '<p>timer</p>',
  loaders: [
    async () => {
      setTimeout(() => { throw new Error('timer broke'); });
      await new Promise((resolve) => { setTimeout(resolve, 20); });
    },
  ],
};
export const BeforePlay = {
  ...Rejected,
  loaders: [async () => { void Promise.reject(new Error('early')); await new Promise((r) => { setTimeout(r, 5); }); }],
  render: () => '<p>play</p>',
  play: () => {},
};
export const Both = {
  render: () => { throw new Error('render broke'); },
  loaders: Thrown.loaders,
};
export const Last = { render: () => '<p>nothing is left over</p>' };
`;

let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-loose-'));
  await Bun.write(join(dir, 'src/Loose.stories.js'), STORIES);
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation(() => {});
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('an error nothing caught fails the story it happened in', async () => {
  const summary = await runTests({ cwd: dir, renderer: 'vanilla', maxWorkers: 1, timeout: 8000 });
  const errors = Object.fromEntries(
    summary.results.map((r) => [r.id.replace('loose--', ''), r.error]),
  );
  ['fine', 'expected', 'caught', 'last'].forEach((fine) => {
    expect(errors).toHaveProperty(fine);
    expect(errors[fine]).toBeUndefined();
  });
  expect(errors['thrown']).toContain('timer broke');
  expect(errors['before-play']).toContain('early');
  // What broke the story comes first
  expect(errors['both']).toBe('render broke');
  expect(errors['rejected']).toStartWith('Found 1 unhandled error while the story was tested');
  expect(errors['rejected']).toContain('no stock');
  expect(errors['rejected']).toContain('dangerouslyIgnoreUnhandledErrors');
});

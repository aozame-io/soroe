/**
 * `soroe test` against a real headless Chrome (Bun.WebView). Chrome comes from BUN_CHROME_PATH
 * or Bun's auto-detection, the same as for `mise run test:stories`.
 */
import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { parseShard, parseWorkers } from '../../src/server/cli/cliOptions';
import { defaultWorkers, runTests } from '../../src/server/runner/runner';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;
const out: string[] = [];

const STORIES = `
export default { title: 'Runner' };
export const Pass = { render: () => '<button>ok</button>' };
export const RenderError = {
  render: () => {
    throw new Error('render broke');
  },
};
export const PlayFail = {
  render: () => '<p>x</p>',
  play: async ({ step }) => {
    await step('look for a button', () => {
      throw new Error('no button');
    });
  },
};
export const AxeError = {
  render: () => '<img src="x.png">',
  parameters: { a11y: { test: 'error' } },
};
export const AxeTodo = { render: () => '<img src="x.png">' };
export const Skipped = { tags: ['!test'], render: () => '' };
`;

test('one page fewer than the CPUs, but both CPUs of a small machine', () => {
  expect([1, 2, 3, 4, 8].map((cpus) => defaultWorkers(cpus))).toEqual([1, 2, 2, 3, 7]);
});

test('--maxWorkers: a number of pages or a share of the CPUs, nothing else', () => {
  expect(['1', '4', ' 12 ', '0'].map((text) => parseWorkers(text, 8))).toEqual([1, 4, 12, 1]);
  expect(['50%', '100%', '1%', '0%'].map((text) => parseWorkers(text, 8))).toEqual([4, 8, 1, 1]);
  ['abc', '', '2.5', '-1', '50 %', '%', '1e2', 'NaN'].forEach((text) => {
    expect(() => parseWorkers(text, 8)).toThrow('--maxWorkers');
  });
});

test('--shard: a part and the number of parts, nothing else', () => {
  expect(['1/1', '2/3', ' 3/3 ', '10/12'].map((text) => parseShard(text))).toEqual([
    { index: 1, count: 1 },
    { index: 2, count: 3 },
    { index: 3, count: 3 },
    { index: 10, count: 12 },
  ]);
  ['0/3', '4/3', '1/0', '2', '1/2/3', 'a/b', '1.5/3', '-1/3', ''].forEach((text) => {
    expect(() => parseShard(text)).toThrow('--shard takes <part>/<parts>');
  });
});

/** In a file of its own, so that the CLI test (default timeout, 15 s) can leave it out. */
const STUCK = `
export default { title: 'Stuck' };
export const Hang = { loaders: [() => new Promise(() => {})], render: () => '' };
`;

/** Reloads the page three times before it renders, as msw does until its service worker is active. */
const RELOADS = `
export default { title: 'Reloads' };
export const Late = {
  loaders: [
    () => {
      const count = Number(sessionStorage.getItem('reloads') ?? 0);
      if (count === 3) return {};
      sessionStorage.setItem('reloads', String(count + 1));
      location.reload();
      return new Promise(() => {});
    },
  ],
  render: () => '<p>late</p>',
};
`;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-runner-'));
  await Bun.write(join(dir, 'src/Runner.stories.js'), STORIES);
  await Bun.write(join(dir, 'src/Stuck.stories.js'), STUCK);
  await Bun.write(join(dir, 'src/Reloads.stories.js'), RELOADS);
  // The a11y checks come from @soroe/addon-a11y, installed here as a link to the workspace package
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(
    join(import.meta.dir, '../../packages/addon-a11y'),
    join(dir, 'node_modules/@soroe/addon-a11y'),
  );
  await Bun.write(
    join(dir, 'soroe.config.js'),
    "export default { addons: ['@soroe/addon-a11y'] };\n",
  );
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});
afterEach(() => {
  process.exitCode = 0;
});

test('runs every story and reports render errors, play failures and a11y errors', async () => {
  const summary = await runTests({ cwd: dir, renderer: 'vanilla', timeout: 3000 });
  const byId = new Map(summary.results.map((r) => [r.id, r]));
  expect(summary).toMatchObject({ passed: 3, failed: 4, skipped: 1 });
  expect(byId.get('runner--pass')?.status).toBe('passed');
  expect(byId.get('reloads--late')).toMatchObject({ status: 'passed' });
  expect(byId.get('runner--axe-todo')).toMatchObject({ status: 'passed', a11yMode: 'todo' });
  expect(byId.get('runner--render-error')).toMatchObject({
    status: 'failed',
    error: 'render broke',
  });
  expect(byId.get('runner--play-fail')).toMatchObject({ status: 'failed', play: 'failed' });
  expect(byId.get('runner--axe-error')?.a11y.map((v) => v.id)).toContain('image-alt');
  expect(byId.get('stuck--hang')?.error).toBe('stuck--hang timed out after 3000 ms');
  const printed = out.join('\n');
  expect(printed).toContain('a11y: ');
  expect(printed).toContain('play step: look for a button');
  expect(printed).toContain('(image-alt)');
}, 60_000);

test('--shard: the parts run every story once between them', async () => {
  const whole = ['runner--pass', 'runner--axe-todo', 'runner--skipped'];
  const parts = await Promise.all(
    [1, 2].map((index) =>
      runTests({ cwd: dir, renderer: 'vanilla', filter: 'runner--', shard: { index, count: 2 } }),
    ),
  );
  const ids = parts.flatMap((p) => p.results.map((r) => r.id));
  expect(ids.toSorted()).toEqual([...new Set(ids)].toSorted());
  whole.slice(0, 2).forEach((id) => {
    expect(ids).toContain(id);
  });
  expect(ids).not.toContain('runner--skipped');
  expect(parts.reduce((sum, p) => sum + p.skipped, 0)).toBe(1);
}, 60_000);

test('a catalog UI that does not build fails the tests, as it fails build --check', async () => {
  const manager = join(dir, '.soroe/manager.ts');
  await Bun.write(manager, `import './no-addon';\n`);
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 同じ出力と終了コードを順に見る
    for (const command of [
      ['test', 'pass'],
      ['build', '--check'],
    ]) {
      out.length = 0;
      process.exitCode = 0;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await cli([...command, '--cwd', dir, '--renderer', 'vanilla']);
      expect(process.exitCode).toBe(1);
      expect(out.join('\n')).toContain('./no-addon');
    }
  } finally {
    await rm(manager);
  }
}, 60_000);

test('the CLI filters stories and sets the exit code', async () => {
  out.length = 0;
  await cli(['test', 'pass', '--cwd', dir, '--renderer', 'vanilla']);
  expect(process.exitCode ?? 0).toBe(0);
  expect(out.join('\n')).toContain('1 passed, 0 failed');
  await cli(['test', 'Runner', '--cwd', dir, '--renderer', 'vanilla']);
  expect(process.exitCode).toBe(1);
  expect(out.at(-1)).toContain('1 skipped');
}, 60_000);

test('a --maxWorkers that is no number is refused, not run with no page at all', async () => {
  // oxlint-disable-next-line no-restricted-syntax -- 同じ出力と終了コードを順に見る
  for (const value of ['abc', 'NaN']) {
    out.length = 0;
    process.exitCode = 0;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await cli(['test', 'pass', '--cwd', dir, '--renderer', 'vanilla', '--maxWorkers', value]);
    expect(process.exitCode).toBe(1);
    expect(out.join('\n')).toContain('--maxWorkers');
    expect(out.join('\n')).not.toContain('passed');
  }
  out.length = 0;
  process.exitCode = 0;
  await cli(['test', 'pass', '--cwd', dir, '--renderer', 'vanilla', '--maxWorkers', '50%']);
  expect(process.exitCode).toBe(0);
  expect(out.join('\n')).toContain('1 passed, 0 failed');
  await expect(
    runTests({ cwd: dir, renderer: 'vanilla', filter: 'pass', maxWorkers: Number.NaN }),
  ).rejects.toThrow('maxWorkers');
}, 60_000);

test('a filter that matches no story fails instead of passing with nothing tested', async () => {
  out.length = 0;
  await cli(['test', 'no-such-story', '--cwd', dir, '--renderer', 'vanilla']);
  expect(process.exitCode).toBe(1);
  expect(out.join('\n')).toContain('no story matches "no-such-story"');
  process.exitCode = 0;
  await cli(['test', 'no-such-story', '--passWithNoTests', '--cwd', dir, '--renderer', 'vanilla']);
  expect(process.exitCode).toBe(0);
  // Stories that are only skipped did match
  out.length = 0;
  process.exitCode = 0;
  await cli(['test', 'runner--skipped', '--cwd', dir, '--renderer', 'vanilla']);
  expect(process.exitCode).toBe(0);
}, 60_000);

test('a catalog without stories fails, but not a part of --shard without any', async () => {
  const empty = join(dir, 'empty');
  await mkdir(empty);
  const args = ['test', '--cwd', empty, '--renderer', 'vanilla'];
  out.length = 0;
  process.exitCode = 0;
  await cli(args);
  expect(process.exitCode).toBe(1);
  expect(out.join('\n')).toContain('the catalog has no stories to test');
  process.exitCode = 0;
  await cli([...args, '--passWithNoTests']);
  expect(process.exitCode).toBe(0);
  await Bun.write(
    join(empty, 'src/One.stories.ts'),
    "export default { title: 'One' }; export const Only = { render: () => 'one' };",
  );
  await cli([...args, '--shard', '2/2']);
  expect(process.exitCode).toBe(0);
}, 60_000);

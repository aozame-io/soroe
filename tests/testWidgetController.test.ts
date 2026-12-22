/** The dev server's side of the sidebar's test widget, with a stand-in for the test process. */
import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { StoryResult } from '../src/client/preview/recorder';
import { loadConfig, type ResolvedConfig } from '../src/config';
import { buildIndex } from '../src/indexer';
import { serverStatuses } from '../src/serverChannel';
import { testWidget } from '../src/testWidget/controller';
import { readSettings, saveSettings } from '../src/testWidget/files';
import type { spawnTests } from '../src/testWidget/spawn';
import {
  a11yOutcome,
  coverageSummary,
  toTestCommand,
  type TestWidgetState,
} from '../src/testWidget/state';
import type { WorkerMessage, WorkerOptions } from '../src/testWidget/worker';
import type { StoryIndex } from '../src/types';

const root = await mkdtemp(join(tmpdir(), 'soroe-widget-'));
let config: ResolvedConfig;
let index: StoryIndex;

const result = (id: string, more: Partial<StoryResult> = {}): StoryResult => ({
  id,
  status: 'passed',
  ms: 1,
  steps: [],
  a11y: [],
  a11yMode: 'off',
  ...more,
});
const violation = { id: 'image-alt', impact: 'critical', help: '', helpUrl: '', nodes: [] };

type FakeRun = {
  options: WorkerOptions;
  send: (msg: WorkerMessage) => void;
  cancelled: boolean;
  exit: () => void;
};
const runs: FakeRun[] = [];
const spawn: typeof spawnTests = (options, send) => {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const run: FakeRun = { options, send, cancelled: false, exit: () => resolve(undefined) };
  runs.push(run);
  return {
    exited: promise,
    cancel: () => {
      run.cancelled = true;
      run.exit();
    },
  };
};
const summary = { passed: 1, failed: 0, skipped: 0, results: [] };

const states: TestWidgetState[] = [];
const last = (): TestWidgetState | undefined => states.at(-1);
const widget = (o: { load?: () => Promise<never> } = {}) =>
  testWidget({
    load: o.load ?? (async () => ({ config, index })),
    overrides: {},
    broadcast: (msg) => {
      states.push(msg.state);
    },
    spawn,
  });
/** Waits for something that takes a few turns of the event loop. */
const waitFor = async (done: () => boolean | Promise<boolean>): Promise<void> => {
  if (await done()) return;
  await Bun.sleep(1);
  await waitFor(done);
};
/** The run started last, once its process is there. */
const nextRun = async (count: number): Promise<FakeRun> => {
  await waitFor(() => runs.length >= count);
  const run = runs.at(-1);
  if (run === undefined) throw new Error('no run');
  return run;
};
const until = async (status: TestWidgetState['status']): Promise<void> => {
  await waitFor(() => last()?.status === status);
};
const values = (typeId: string): Record<string, string | undefined> =>
  Object.fromEntries(
    Object.entries(serverStatuses().getState()).map(([id, byType]) => [id, byType[typeId]?.value]),
  );

beforeAll(async () => {
  const files = {
    'soroe.config.js':
      "export default { renderer: 'vanilla', stories: ['src/*.stories.js'], preview: 'preview.js' };",
    'preview.js': "import './theme.css';\nexport default {};",
    'theme.css': 'body { margin: 0 }',
    'src/a.js': 'export const a = 1;',
    'src/A.stories.js': `import { a } from './a.js';
export default { title: 'A' };
export const One = { render: () => String(a) };
export const Two = { render: () => 'two' };
export const Off = { tags: ['!test'], render: () => '' };`,
    'src/B.stories.js': "export default { title: 'B' };\nexport const One = { render: () => 'b' };",
  };
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  config = await loadConfig(root);
  ({ index } = await buildIndex(config));
  for (const method of ['log', 'warn', 'error'] as const)
    spyOn(console, method).mockImplementation(() => undefined);
});
beforeEach(() => {
  runs.length = 0;
  states.length = 0;
});
afterAll(() => rm(root, { recursive: true, force: true }));

test('commands of a page are checked', () => {
  expect(toTestCommand('run')).toBeUndefined();
  expect(toTestCommand({ action: 'run' })).toBeUndefined();
  expect(toTestCommand({ action: 'run', triggeredBy: 'x', storyIds: [1] })).toBeUndefined();
  expect(toTestCommand({ action: 'nope', triggeredBy: 'x' })).toBeUndefined();
  expect(toTestCommand({ action: 'cancel', more: 1 })).toEqual({ action: 'cancel' });
  expect(toTestCommand({ action: 'config', config: { a11y: true, coverage: 'x' } })).toEqual({
    action: 'config',
    config: { a11y: true, coverage: false },
  });
});

test('coverage is coloured by the watermarks 50 and 80', () => {
  expect([49, 50, 79.4, 79.6].map((n) => coverageSummary(n).status)).toEqual([
    'negative',
    'warning',
    'warning',
    'positive',
  ]);
});

test('accessibility violations are an error or a warning, unless the test failed', () => {
  const found = { a11y: [violation] };
  expect(a11yOutcome(result('x', { ...found, a11yMode: 'error' }))).toBe('error');
  expect(a11yOutcome(result('x', { ...found, a11yMode: 'todo' }))).toBe('warning');
  expect(a11yOutcome(result('x', { a11yMode: 'todo' }))).toBe('success');
  expect(a11yOutcome(result('x', { ...found, a11yMode: 'todo', error: 'e' }))).toBeUndefined();
});

test('a run of everything reports progress, statuses and coverage', async () => {
  const w = widget();
  await w.restore();
  expect(last()?.config).toEqual({ coverage: false, a11y: false });
  w.receive({ action: 'config', config: { coverage: true, a11y: true } });
  w.receive({ action: 'run', triggeredBy: 'run-all' });
  // the buttons are off meanwhile
  w.receive({ action: 'run', triggeredBy: 'global' });
  const run = await nextRun(1);
  expect(run.options).toMatchObject({ cwd: root, storyIds: undefined, a11y: true });
  expect(run.options.coverageDir).toBe(join(config.cacheDir, 'coverage'));
  run.send({ type: 'start', total: 3 });
  expect(last()).toMatchObject({ status: 'running', run: { total: 3, success: 0 } });
  run.send({ type: 'result', result: result('a--one', { a11yMode: 'todo', a11y: [violation] }) });
  run.send({ type: 'result', result: result('a--two', { play: 'failed' }) });
  const coverage = { table: '', lines: 72.6 };
  run.send({ type: 'done', summary: { ...summary, coverage } });
  run.exit();
  await until('succeeded');
  expect(last()?.run).toMatchObject({
    total: 2,
    success: 1,
    error: 1,
    coverage: { percentage: 73, status: 'warning' },
  });
  expect(values('storybook/component-test')).toEqual({
    'a--one': 'status-value:success',
    'a--two': 'status-value:error',
  });
  expect(values('storybook/a11y')['a--one']).toBe('status-value:warning');
  expect(runs).toHaveLength(1);
  w.receive({ action: 'clear' });
  expect(last()?.run.coverage).toBeUndefined();
  // the checkboxes are back after a restart, once they are on disk (saving does not hold up the run)
  await waitFor(async () => {
    const { coverage: isSaved } = await readSettings(config);
    return isSaved;
  });
  const again = widget();
  await again.restore();
  expect(again.message().state.config).toEqual({ coverage: true, a11y: true });
});

test('a run can be stopped; a crash keeps its error', async () => {
  const w = widget();
  w.receive({ action: 'cancel' });
  expect(states).toEqual([]);
  w.receive({ action: 'run', triggeredBy: 'story', storyIds: ['a--one'] });
  const run = await nextRun(1);
  expect(run.options).toMatchObject({ storyIds: ['a--one'], coverageDir: undefined });
  w.receive({ action: 'cancel' });
  expect(last()?.cancelling).toBe(true);
  await until('pending');
  expect(run.cancelled).toBe(true);
  expect(last()).toMatchObject({ cancelling: false, fatalError: undefined });

  w.receive({ action: 'run', triggeredBy: 'global' });
  const crash = await nextRun(2);
  crash.send({ type: 'error', message: 'no Chrome', stack: 'at x' });
  crash.exit();
  await until('crashed');
  expect(last()?.fatalError).toEqual({ message: 'no Chrome', stack: 'at x' });
});

test('a config that does not load is a crash too', async () => {
  const w = widget({ load: () => Promise.reject(new Error('bad config')) });
  w.receive({ action: 'run', triggeredBy: 'global' });
  await until('crashed');
  expect(last()?.fatalError?.message).toBe('bad config');
  w.receive({ action: 'watch', to: true });
  // logged, not thrown
  await w.filesChanged([join(root, 'src/a.js')]);
});

test('watch mode tests what a file affects, and a newer change replaces the run', async () => {
  const w = widget();
  await w.filesChanged([join(root, 'src/a.js')]);
  expect(runs).toHaveLength(0);
  w.receive({ action: 'watch', to: true });
  await w.filesChanged([join(root, 'README.md')]);
  expect(runs).toHaveLength(0);

  void w.filesChanged([join(root, 'src/a.js')]);
  const first = await nextRun(1);
  expect(first.options.storyIds).toEqual(['a--one', 'a--two']);
  first.send({ type: 'result', result: result('a--one') });
  void w.filesChanged([join(root, 'src/B.stories.js')]);
  const second = await nextRun(2);
  expect(first.cancelled).toBe(true);
  // with the one the first run had not come to
  expect(second.options.storyIds).toEqual(['a--two', 'b--one']);
  second.send({ type: 'done', summary });
  second.exit();
  await until('succeeded');

  // something the preview imports affects every story
  void w.filesChanged([join(root, 'theme.css')]);
  const all = await nextRun(3);
  expect(all.options.storyIds).toEqual(['a--one', 'a--two', 'b--one']);
  // turned off while a change waits for its turn
  void w.filesChanged([join(root, 'src/a.js')]);
  w.receive({ action: 'watch', to: false });
  await until('pending');
  await Bun.sleep(5);
  expect(runs).toHaveLength(3);
});

test('a watch run waits for the run of an agent, which gets its summary', async () => {
  const w = widget();
  w.receive({ action: 'watch', to: true });
  const agent = w.runForAgent(new Set(['b--one']), true);
  const run = await nextRun(1);
  expect(run.options).toMatchObject({ storyIds: ['b--one'], a11y: true });
  void w.filesChanged([join(root, 'src/a.js')]);
  void w.filesChanged([join(root, 'src/B.stories.js')]);
  await Bun.sleep(30);
  expect(runs).toHaveLength(1);
  run.send({ type: 'done', summary });
  run.exit();
  expect(await agent).toEqual(summary);
  const next = await nextRun(2);
  expect(next.options.storyIds).toEqual(['a--one', 'a--two', 'b--one']);
  await w.close();
  expect(next.cancelled).toBe(true);
  await expect(w.runForAgent(undefined, false)).rejects.toThrow('stopping');
});

test('the coverage report is served, and nothing else of the folder', async () => {
  const w = widget();
  const dir = join(config.cacheDir, 'coverage');
  await Bun.write(join(dir, 'index.html'), '<h1>Coverage</h1>');
  await Bun.write(join(dir, 'lcov.info'), 'x');
  const res = await w.respond('/coverage/index.html');
  expect(await res?.text()).toBe('<h1>Coverage</h1>');
  expect(res?.headers.get('content-security-policy')).toContain("default-src 'none'");
  const refused = [
    '/index.html',
    '/coverage/lcov.info',
    '/coverage/../x.html',
    '/coverage/no.html',
  ];
  expect(await Promise.all(refused.map((path) => w.respond(path)))).toEqual(
    refused.map(() => undefined),
  );
});

test('settings that cannot be saved are only a warning', async () => {
  await Bun.write(join(root, 'file'), '');
  await saveSettings({ ...config, cacheDir: join(root, 'file') }, { coverage: true, a11y: true });
  expect(await readSettings({ ...config, cacheDir: join(root, 'file') })).toEqual({
    coverage: false,
    a11y: false,
  });
});

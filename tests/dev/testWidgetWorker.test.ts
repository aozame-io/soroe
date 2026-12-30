/** The process a test run of the sidebar's test widget happens in, with a real headless Chrome. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { spawnTests } from '../../src/server/testWidget/spawn';
import {
  serveWorker,
  type WorkerMessage,
  type WorkerOptions,
} from '../../src/server/testWidget/worker';
import { warmChrome } from '../support/chrome';

const root = await mkdtemp(join(tmpdir(), 'soroe-worker-'));
const report = join(root, 'report');
warmChrome();

beforeAll(async () => {
  const files = {
    'soroe.config.js': "export default { renderer: 'vanilla', stories: ['src/*.stories.js'] };",
    'src/math.js': "export const half = (n) => n / 2;\nexport const tag = '<b>';\n",
    'src/A.stories.js': `import { half } from './math.js';
export default { title: 'A' };
export const One = { render: () => '<p>' + String(half(2)) + '</p>' };
export const Broken = { render: () => { throw new Error('render broke'); } };`,
    'broken/soroe.config.js': "export default { renderer: 'vanilla', stories: ['*.stories.js'] };",
    'broken/B.stories.js':
      "import './nope';\nexport default { title: 'B' };\nexport const One = {};",
  };
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  spyOn(console, 'log').mockImplementation(() => undefined);
});
afterAll(() => rm(root, { recursive: true, force: true }));

const options: WorkerOptions = { cwd: root, overrides: {}, a11y: false };

/** A list, and what adds to it. */
function inbox(): { sent: WorkerMessage[]; add: (msg: WorkerMessage) => void } {
  const sent: WorkerMessage[] = [];
  return {
    sent,
    add: (msg) => {
      sent.push(msg);
    },
  };
}

/** The worker's code in this process, with the messages of a parent that sends `messages`. */
async function served(goesAway: boolean, ...messages: unknown[]): Promise<WorkerMessage[]> {
  const sent: WorkerMessage[] = [];
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const listeners: Record<string, (msg?: unknown) => void> = {};
  serveWorker({
    on: (event, listener) => {
      listeners[event] = listener;
    },
    send: (msg) => {
      sent.push(msg);
    },
    exit: () => resolve(undefined),
  });
  messages.forEach((msg) => {
    listeners['message']?.(msg);
  });
  if (goesAway) listeners['disconnect']?.();
  await promise;
  return sent;
}

test('reports the start, every result, and the end with the coverage pages', async () => {
  const { sent, add } = inbox();
  await spawnTests({ ...options, coverageDir: report }, add).exited;
  expect(sent[0]).toEqual({ type: 'start', total: 2 });
  const results = sent.flatMap((m) => (m.type === 'result' ? [m.result] : []));
  expect(results.map((r) => `${r.id} ${r.status}`).toSorted()).toEqual([
    'a--broken failed',
    'a--one passed',
  ]);
  expect(sent.at(-1)).toMatchObject({ type: 'done', summary: { passed: 1, failed: 1 } });
  const index = await Bun.file(join(report, 'index.html')).text();
  expect(index).toContain('<a href="file-1.html">src/math.js</a>');
  const page = await Bun.file(join(report, 'file-1.html')).text();
  expect(page).toContain('&lt;b&gt;');
  expect(page).toContain('class="hit"');
}, 60_000);

test('the worker sends the same from inside this process', async () => {
  const sent = await served(false, { ...options, storyIds: ['a--one'], coverageDir: report });
  expect(sent.map((m) => m.type)).toEqual(['start', 'result', 'done']);
}, 60_000);

test('stops when asked to, or when the dev server goes away', async () => {
  const { sent, add } = inbox();
  const run = spawnTests(options, add);
  run.cancel();
  run.cancel();
  await run.exited;
  expect(sent.at(-1)?.type).toBe('error');
  [await served(true, options), await served(false, options, 'cancel')].forEach((stopped) => {
    expect(stopped.at(-1)?.type).toBe('error');
  });
}, 60_000);

test('a build that fails is reported with its message', async () => {
  const { sent, add } = inbox();
  const cwd = join(root, 'broken');
  await spawnTests({ ...options, cwd }, add).exited;
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ type: 'error' });
  expect(JSON.stringify(sent[0])).toContain('./nope');
}, 60_000);

test('a process that does not stop in time is killed', async () => {
  const { sent, add } = inbox();
  const run = spawnTests(options, add, 1);
  run.cancel();
  await run.exited;
  expect(sent.at(-1)).toMatchObject({ type: 'error' });
  expect(JSON.stringify(sent.at(-1))).toContain('exited early');
}, 60_000);

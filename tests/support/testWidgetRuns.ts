/** A test widget of the dev server with a stand-in for the test process (see testWidget*.test.ts). */
import { afterAll, beforeAll, beforeEach, spyOn } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';
import { serverStatuses } from '../../src/server/status/serverChannel';
import { testWidget } from '../../src/server/testWidget/controller';
import type { spawnTests } from '../../src/server/testWidget/spawn';
import type { WorkerMessage, WorkerOptions } from '../../src/server/testWidget/worker';
import type { TestWidgetState } from '../../src/shared/status/testWidgetState';
import type { StoryIndex } from '../../src/shared/types';
import type { StoryResult } from '../../src/ui/preview/recorder';

export const root = await mkdtemp(join(tmpdir(), 'soroe-widget-'));
export const project = await setUp();

export const result = (id: string, more: Partial<StoryResult> = {}): StoryResult => ({
  id,
  status: 'passed',
  ms: 1,
  steps: [],
  a11y: [],
  a11yMode: 'off',
  ...more,
});
export const violation = { id: 'image-alt', impact: 'critical', help: '', helpUrl: '', nodes: [] };

export type FakeRun = {
  options: WorkerOptions;
  send: (msg: WorkerMessage) => void;
  cancelled: boolean;
  exit: () => void;
};
export const runs: FakeRun[] = [];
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
export const summary = { passed: 1, failed: 0, skipped: 0, stories: 1, results: [] };

export const states: TestWidgetState[] = [];
export const last = (): TestWidgetState | undefined => states.at(-1);
export const widget = (o: { load?: () => Promise<typeof project> } = {}) =>
  testWidget({
    load: o.load ?? (async () => project),
    overrides: {},
    broadcast: (msg) => {
      states.push(msg.state);
    },
    spawn,
  });
/** Waits for something that takes a few turns of the event loop. */
export const waitFor = async (done: () => boolean | Promise<boolean>): Promise<void> => {
  if (await done()) return;
  await Bun.sleep(1);
  await waitFor(done);
};
/** The run started last, once its process is there. */
export const nextRun = async (count: number): Promise<FakeRun> => {
  await waitFor(() => runs.length >= count);
  const run = runs.at(-1);
  if (run === undefined) throw new Error('no run');
  return run;
};
export const until = async (status: TestWidgetState['status']): Promise<void> => {
  await waitFor(() => last()?.status === status);
};
export const values = (typeId: string): Record<string, string | undefined> =>
  Object.fromEntries(
    Object.entries(serverStatuses().getState()).map(([id, byType]) => [id, byType[typeId]?.value]),
  );

/** A small project on disk, with its index. */
async function setUp(): Promise<{ config: ResolvedConfig; index: StoryIndex }> {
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
  const config = await loadConfig(root);
  const { index } = await buildIndex(config);
  return { config, index };
}

/** Registers the hooks of a test file: quiet logs, a fresh list of runs, and the project removed at the end. */
export function setupWidget(): void {
  beforeAll(() => {
    (['log', 'warn', 'error'] as const).forEach((method) => {
      spyOn(console, method).mockImplementation(() => undefined);
    });
  });
  beforeEach(() => {
    runs.length = 0;
    states.length = 0;
  });
  afterAll(() => rm(root, { recursive: true, force: true }));
}

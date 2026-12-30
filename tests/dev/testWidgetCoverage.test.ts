/** When the test widget of the dev server collects coverage, and how long it keeps it. */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import {
  last,
  nextRun,
  project,
  runs,
  summary,
  until,
  setupWidget,
  waitFor,
  widget,
} from '../support/testWidgetRuns';

setupWidget();

const COVERAGE_DIR = join(project.config.cacheDir, 'coverage');

/** A widget whose last run covered 90% of the lines, with the coverage checkbox on. */
async function covered(): Promise<ReturnType<typeof widget>> {
  const w = widget();
  w.receive({ action: 'config', config: { coverage: true, a11y: false } });
  w.receive({ action: 'run', triggeredBy: 'global' });
  const run = await nextRun(1);
  expect(run.options.coverageDir).toBe(COVERAGE_DIR);
  run.send({ type: 'done', summary: { ...summary, coverage: { table: '', lines: 90 } } });
  run.exit();
  await until('succeeded');
  return w;
}

test('watch mode drops the coverage, which its partial runs would make wrong', async () => {
  const w = await covered();
  w.receive({ action: 'watch', to: false });
  expect(last()?.run.coverage).toEqual({ percentage: 90, status: 'positive' });
  w.receive({ action: 'watch', to: true });
  expect(last()).toMatchObject({ watching: true, run: { coverage: undefined } });
  // not even a run of everything collects it meanwhile
  w.receive({ action: 'run', triggeredBy: 'global' });
  const run = await nextRun(2);
  expect(run.options.coverageDir).toBeUndefined();
  await w.close();
});

test('a run of an agent tests everything without `only`, and never collects coverage', async () => {
  const w = await covered();
  const agent = w.runForAgent(undefined, true);
  const run = await nextRun(2);
  expect(run.options).toMatchObject({ storyIds: undefined, a11y: true, coverageDir: undefined });
  run.send({ type: 'done', summary });
  run.exit();
  expect(await agent).toEqual(summary);
});

test('a run stopped while the index is being rebuilt starts no process', async () => {
  const loading = Promise.withResolvers<typeof project>();
  const w = widget({ load: () => loading.promise });
  w.receive({ action: 'run', triggeredBy: 'global' });
  w.receive({ action: 'cancel' });
  loading.resolve(project);
  await waitFor(() => last()?.status !== 'running');
  expect(last()).toMatchObject({ status: 'pending', cancelling: false, fatalError: undefined });
  expect(runs).toHaveLength(0);
});

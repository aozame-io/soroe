/**
 * The dev server's side of the test widget (Storybook 11's Vitest addon): starts, stops and
 * watches test runs, keeps what the widget shows, and puts the results into the status store,
 * from where the sidebar rows of every open page get their icons.
 */
import type { StoryResult } from '../client/preview/recorder';
import type { ConfigOverrides, ResolvedConfig } from '../config/config';
import { log } from '../log';
import type { TestSummary } from '../runner/runner';
import { serverStatuses } from '../status/serverChannel';
import { createStatusStore } from '../status/statusStore';
import {
  A11Y_TYPE_ID,
  COMPONENT_TEST_TYPE_ID,
  coverageSummary,
  INITIAL_STATE,
  isFullRun,
  statusesOf,
  testFailed,
  toTestCommand,
  type TestCommand,
  type TestConfig,
  type TestWidgetMessage,
  type TestWidgetState,
} from '../status/testWidgetState';
import type { StoryIndex } from '../types';
import { affectedStories, withTests } from './affected';
import { resultBatch } from './batch';
import { coverageDir, coverageResponse, readSettings, saveSettings } from './files';
import { spawnTests, type TestProcess } from './spawn';

type Loaded = { config: ResolvedConfig; index: StoryIndex };
type RunRequest = {
  triggeredBy: string;
  storyIds?: string[] | undefined;
  config?: TestConfig | undefined;
};
type Outcome =
  | { summary: TestSummary; error?: undefined }
  | { summary?: undefined; error: string; stack?: string | undefined };
/** A run that is going on. */
type Active = {
  request: RunRequest;
  process: TestProcess | undefined;
  cancelled: boolean;
  /** Stories of a focused run without a result yet. */
  left: Set<string>;
  finished: Promise<Outcome>;
};

const { fullStatusStore, getStatusStoreByTypeId } = createStatusStore(serverStatuses());

const failure = (error: unknown): Outcome =>
  error instanceof Error
    ? { error: error.message, stack: error.stack }
    : { error: String(error), stack: undefined };

export function testWidget(o: {
  /** The config and index as they are now (after a rebuild in progress). */
  load: () => Promise<Loaded>;
  overrides: ConfigOverrides;
  broadcast: (msg: TestWidgetMessage) => void;
  /** Swapped out by tests. */
  spawn?: typeof spawnTests;
}) {
  const spawn = o.spawn ?? spawnTests;
  let state = INITIAL_STATE;
  let active: Active | undefined;
  let closed = false;

  const set = (patch: Partial<TestWidgetState>): void => {
    state = { ...state, ...patch };
    o.broadcast({ type: 'tests', state });
  };
  const setRun = (patch: Partial<TestWidgetState['run']>): void => {
    set({ run: { ...state.run, ...patch } });
  };

  const showResults = (results: StoryResult[]): void => {
    fullStatusStore.set(results.flatMap((r) => statusesOf(r)));
    const failed = results.filter((r) => testFailed(r)).length;
    const { success, error } = state.run;
    setRun({ success: success + results.length - failed, error: error + failed });
  };

  /** Runs the process, and returns how it ended. */
  const execute = async (run: Active): Promise<Outcome> => {
    const { request } = run;
    const { config, index } = await o.load();
    const { a11y, coverage } = request.config ?? state.config;
    const storyIds =
      request.storyIds === undefined ? undefined : withTests(index, request.storyIds);
    [COMPONENT_TEST_TYPE_ID, A11Y_TYPE_ID].forEach((typeId) => {
      getStatusStoreByTypeId(typeId).unset(storyIds);
    });
    run.left = new Set(storyIds);
    // stopped while the index was being rebuilt
    if (run.cancelled) return { error: 'cancelled' };

    const batch = resultBatch(showResults);
    const ended: { outcome: Outcome } = { outcome: { error: 'No result from the test process' } };
    const covers = coverage && isFullRun(request.triggeredBy) && !state.watching;
    run.process = spawn(
      {
        cwd: config.root,
        overrides: o.overrides,
        storyIds,
        a11y,
        coverageDir: covers ? coverageDir(config) : undefined,
      },
      (msg) => {
        if (msg.type === 'start') setRun({ total: msg.total });
        else if (msg.type === 'result') {
          run.left.delete(msg.result.id);
          batch.add(msg.result);
        } else if (msg.type === 'done') ended.outcome = { summary: msg.summary };
        else ended.outcome = { error: msg.message, stack: msg.stack };
      },
    );
    await run.process.exited;
    batch.flush();
    return ended.outcome;
  };

  const finish = (run: Active, outcome: Outcome): void => {
    const { success, error } = state.run;
    const { summary } = outcome;
    const crashed = summary === undefined && !run.cancelled;
    if (crashed) log.error(`tests did not complete: ${outcome.error}`);
    else if (summary !== undefined)
      log.info(`tests: ${String(success)} passed, ${String(error)} failed`);
    const covered = summary?.coverage;
    set({
      status: run.cancelled ? 'pending' : crashed ? 'crashed' : 'succeeded',
      cancelling: false,
      fatalError: crashed ? { message: outcome.error, stack: outcome.stack } : undefined,
      run: {
        ...state.run,
        total: success + error,
        finishedAt: Date.now(),
        coverage: covered === undefined ? undefined : coverageSummary(covered.lines),
      },
    });
  };

  const start = (request: RunRequest): Active => {
    const { promise, resolve } = Promise.withResolvers<Outcome>();
    const run: Active = {
      request,
      process: undefined,
      cancelled: false,
      left: new Set(),
      finished: promise,
    };
    active = run;
    const { triggeredBy } = request;
    set({ status: 'running', fatalError: undefined, run: { ...INITIAL_STATE.run, triggeredBy } });
    void (async () => {
      let outcome: Outcome;
      try {
        outcome = await execute(run);
      } catch (error) {
        outcome = failure(error);
      }
      active = undefined;
      if (!closed) finish(run, outcome);
      resolve(outcome);
    })();
    return run;
  };

  const cancel = (): void => {
    if (active === undefined || active.cancelled) return;
    active.cancelled = true;
    set({ cancelling: true });
    active.process?.cancel();
  };

  /**
   * Starts a run once no other is going on. Nothing is awaited between the check and the start, so
   * two that waited for the same run do not both start.
   */
  const startWhenIdle = async (
    request: () => RunRequest | undefined,
  ): Promise<Active | undefined> => {
    if (active !== undefined) {
      await active.finished;
      return startWhenIdle(request);
    }
    const next = closed ? undefined : request();
    return next === undefined ? undefined : start(next);
  };

  /**
   * Stories to test after file changes. One watch run waits at a time and takes later changes
   * along. It replaces a watch run that is going on, and waits for the end of any other.
   */
  let queued: Set<string> | undefined;
  const watchRun = async (ids: string[]): Promise<void> => {
    const waiting = queued;
    if (waiting !== undefined) {
      ids.forEach((id) => {
        waiting.add(id);
      });
      return;
    }
    const wanted = new Set(ids);
    queued = wanted;
    const before = active;
    if (before?.request.triggeredBy === 'watch') {
      cancel();
      await before.finished;
      // what it had not come to
      before.left.forEach((id) => {
        wanted.add(id);
      });
    }
    await startWhenIdle(() => {
      queued = undefined;
      return state.watching ? { triggeredBy: 'watch', storyIds: [...wanted] } : undefined;
    });
  };

  const configure = async (config: TestConfig): Promise<void> => {
    set({ config });
    const loaded = await o.load();
    await saveSettings(loaded.config, config);
  };

  const command = (cmd: TestCommand): void => {
    if (cmd.action === 'cancel') cancel();
    else if (cmd.action === 'config') void configure(cmd.config);
    else if (cmd.action === 'clear') setRun({ coverage: undefined });
    else if (cmd.action === 'watch')
      set({ watching: cmd.to, run: cmd.to ? { ...state.run, coverage: undefined } : state.run });
    // the buttons are off during a run; another page may be a moment behind
    else if (active === undefined) start(cmd);
  };

  return {
    /** Reads the settings of the last time. */
    async restore(): Promise<void> {
      const { config } = await o.load();
      set({ config: await readSettings(config) });
    },
    /** What a page that has just connected gets. */
    message: (): TestWidgetMessage => ({ type: 'tests', state }),
    /** A `tests` message of a page. */
    receive: (msg: unknown): void => {
      const cmd = toTestCommand(msg);
      if (cmd !== undefined) command(cmd);
    },
    /** A run of the MCP tools (all tests without `only`), shown in the widget like the others. */
    runForAgent: async (
      only: ReadonlySet<string> | undefined,
      a11y: boolean,
    ): Promise<TestSummary> => {
      const run = await startWhenIdle(() => ({
        triggeredBy: 'external:mcp',
        storyIds: only === undefined ? undefined : [...only],
        config: { coverage: false, a11y },
      }));
      if (run === undefined) throw new Error('The dev server is stopping');
      const { summary, error } = await run.finished;
      if (run.cancelled) throw new Error('The test run was stopped in the catalog');
      if (summary === undefined) throw new Error(error);
      return summary;
    },
    /** Files changed (absolute paths): in watch mode, tests the stories they affect. */
    async filesChanged(files: string[]): Promise<void> {
      if (!state.watching) return;
      try {
        const { config, index } = await o.load();
        const ids = await affectedStories(config, index, files);
        if (ids.length > 0) await watchRun(ids);
      } catch (error) {
        log.error(`could not find the tests to run: ${String(error)}`);
      }
    },
    async respond(pathname: string): Promise<Response | undefined> {
      if (!pathname.startsWith('/coverage/')) return undefined;
      const { config } = await o.load();
      return coverageResponse(config, pathname);
    },
    async close(): Promise<void> {
      closed = true;
      const run = active;
      cancel();
      await run?.finished;
    },
  };
}

/**
 * Runs a story's `play` function and reports each interaction to the Interactions panel.
 *
 * Interactions are `step()` calls and the async helpers from `@soroe/soroe` (`type`, `waitFor`,
 * `sleep`), which call the hook installed here. Like Storybook's debugger, a run can pause
 * before interaction N: going "back" re-renders the story and replays the first N - 1, then waits.
 */
import {
  ensureTestApi,
  loadedTestApi,
  playExtras,
  setInstrument,
  type Instrument,
} from '../../instrument';
import { mountNotDestructured, type Mount } from '../../mountUtils';
import type { Args, Parameters, PlayFunction, StoryContext } from '../../types';
import type { PlayStatus, PlayStep, ToManager, ToPreview } from '../channel';
import { plainText } from './plainText';

export type PlayReporter = (
  status: PlayStatus,
  steps: PlayStep[],
  error?: string,
  stack?: string,
) => void;

/** Thrown into a run that was replaced by a new one (rerun, back, start). */
class PlayCancelledError extends Error {
  constructor() {
    super('Play run cancelled');
    this.name = 'PlayCancelledError';
  }
}

const stackOf = (error: unknown): string | undefined =>
  error instanceof Error ? error.stack : undefined;

function message(error: unknown): string {
  return plainText(error instanceof Error ? error.message : String(error));
}

export type PlayRun = {
  /** Number of interactions started so far. */
  readonly position: number;
  /** Run the next interaction, then pause again. */
  next: () => void;
  /** Run to the end without pausing. */
  end: () => void;
  /** Abort the run; it settles without reporting anything more. */
  cancel: () => void;
  readonly done: Promise<void>;
};

export type PlayOptions = {
  /** Pause before the interaction with this index (0 = before the first). Omit to run through. */
  pauseAt?: number | undefined;
  /** Steps of the previous complete run, shown as pending after the pause point. */
  expected?: readonly PlayStep[] | undefined;
  /**
   * Runs after `play` succeeds, still recorded in the panel (the `afterEach` hooks, and the check
   * that a `play` destructuring `mount` called it). A throw fails the run.
   */
  after?: (() => unknown) | undefined;
};

const pending = (label: string, depth = 0): PlayStep => ({ label, status: 'pending', depth });

function finish(s: PlayStep, t0: number, error?: unknown): void {
  s.status = error === undefined ? 'passed' : 'failed';
  if (error !== undefined) s.error = message(error);
  s.ms = Math.round(performance.now() - t0);
}

/** The story context `play` gets, plus `mount` when `play` renders the story itself. */
export type PlayInput = StoryContext & { mount?: Mount | undefined };

export function runPlay(
  play: PlayFunction,
  context: PlayInput,
  report: PlayReporter,
  options: PlayOptions = {},
): PlayRun {
  const steps: PlayStep[] = [];
  let { pauseAt } = options;
  let depth = 0;
  /** Running interactions other than `step` (a matcher inside a `waitFor` callback is not a pause point). */
  let inCall = 0;
  let gate: PromiseWithResolvers<undefined> | undefined;
  let cancelled = false;

  const snapshot = (): PlayStep[] => steps.map((s) => ({ ...s }));
  /** While paused, what is still ahead (from the previous run) is shown greyed out. */
  const withPending = (): PlayStep[] => [
    ...snapshot(),
    ...(options.expected ?? []).slice(steps.length).map((s) => pending(s.label, s.depth)),
  ];

  async function waitIfPaused(): Promise<void> {
    if (pauseAt === undefined || steps.length < pauseAt) return;
    gate = Promise.withResolvers<undefined>();
    report('paused', withPending());
    try {
      await gate.promise;
    } finally {
      gate = undefined;
    }
  }

  const begin = (label: string): PlayStep => {
    if (cancelled) throw new PlayCancelledError();
    const s: PlayStep = { label, status: 'running', depth };
    steps.push(s);
    report('running', snapshot());
    return s;
  };

  async function record<T>(label: string, fn: () => Promise<T>, isStep: boolean): Promise<T> {
    if (cancelled) throw new PlayCancelledError();
    await waitIfPaused();
    const s = begin(label);
    const t0 = performance.now();
    depth += 1;
    if (!isStep) inCall += 1;
    try {
      const value = await fn();
      finish(s, t0);
      return value;
    } catch (error) {
      finish(s, t0, error);
      throw error;
    } finally {
      depth -= 1;
      if (!isStep) inCall -= 1;
    }
  }
  const run: Instrument['run'] = (label, fn) => record(label, fn, false);

  const runInstant = <T>(label: string, fn: () => T): T => {
    const s = begin(label);
    const t0 = performance.now();
    try {
      const value = fn();
      finish(s, t0);
      return value;
    } catch (error) {
      finish(s, t0, error);
      throw error;
    }
  };
  /**
   * expect matchers / fireEvent: synchronous, unless the debugger pauses before this one. Then,
   * like Storybook's instrumenter, the call returns a promise that runs it once resumed.
   */
  const instant: Instrument['instant'] = (label, fn) => {
    const pausesHere = pauseAt !== undefined && steps.length >= pauseAt && inCall === 0;
    if (!pausesHere) return runInstant(label, fn);
    return waitIfPaused().then(() => {
      if (cancelled) throw new PlayCancelledError();
      return runInstant(label, fn);
    });
  };
  const interaction: Instrument = { run, instant };

  const step = async (label: string, fn: () => unknown): Promise<void> => {
    await record(
      label,
      async () => {
        await fn();
      },
      true,
    );
  };

  async function execute(): Promise<void> {
    const previous = setInstrument(interaction);
    try {
      report('running', snapshot());
      // `canvas` / `userEvent`, as in Storybook 9, come from @soroe/soroe/test.
      await play({
        ...context,
        ...(await playExtras(context.canvasElement)),
        mount: context.mount ?? mountNotDestructured,
        step,
      });
      if (!cancelled) await options.after?.();
      if (!cancelled) report('passed', snapshot());
    } catch (error) {
      if (!cancelled) report('failed', snapshot(), message(error), stackOf(error));
    } finally {
      // Restore only if a newer run has not installed its own hook meanwhile.
      const now = setInstrument(previous);
      if (now !== interaction) setInstrument(now);
    }
  }

  const done = execute();
  return {
    get position() {
      return steps.length;
    },
    next: () => {
      pauseAt = steps.length + 1;
      gate?.resolve(undefined);
    },
    end: () => {
      pauseAt = undefined;
      gate?.resolve(undefined);
    },
    cancel: () => {
      cancelled = true;
      gate?.reject(new PlayCancelledError());
    },
    done,
  };
}

export type PlayAction = Extract<ToPreview, { type: 'playControl' }>['action'];

/** The current run plus each story's last complete run (for the pending list while paused). */
export function createPlaySession() {
  let current: PlayRun | undefined;
  /** Where the story on screen stands when no run is waiting: held, or its args have changed since. */
  let position: number | undefined;
  const last = new Map<string, PlayStep[]>();
  return {
    /**
     * Before rendering (Storybook runs this as a loader): loads @soroe/soroe/test for stories with
     * a play function, and resets spies per `parameters.test` (restoreMocks by default).
     */
    async prepare(parameters: Parameters, args: Args, hasPlay: boolean): Promise<void> {
      const api = hasPlay ? await ensureTestApi() : loadedTestApi();
      api?.resetMocks(parameters, args);
    },
    /** The story is shown without its play function: "forward" and "to the end" start it. */
    hold(id: string, post: (msg: ToManager) => void): void {
      position = 0;
      const steps = (last.get(id) ?? []).map(({ label, depth }) => pending(label, depth));
      post({ type: 'playStatus', id, status: 'paused', steps });
    },
    async start(
      id: string,
      play: PlayFunction,
      context: PlayInput,
      post: (msg: ToManager) => void,
      pauseAt?: number,
      after?: () => unknown,
    ): Promise<void> {
      const run = runPlay(
        play,
        context,
        (status, steps, error, stack) => {
          if (status === 'passed' || status === 'failed') last.set(id, steps);
          post({
            type: 'playStatus',
            id,
            status,
            steps,
            ...(error === undefined ? {} : { error, stack }),
          });
        },
        { pauseAt, expected: last.get(id), after },
      );
      current = run;
      await run.done;
    },
    /**
     * `next` / `end` resume the paused run. Everything else needs the story rendered again, and
     * returns the interaction to pause before then (`undefined` in it: none). `undefined`: nothing to do.
     */
    control(action: PlayAction, at = 0): { pauseAt: number | undefined } | undefined {
      const run = current;
      const from = run?.position ?? position;
      if (from === undefined) return undefined;
      if (run !== undefined && action === 'next') run.next();
      else if (run !== undefined && action === 'end') run.end();
      else {
        run?.cancel();
        const pauseAt = { start: 0, back: from - 1, goto: at, next: from + 1, end: undefined }[
          action
        ];
        return { pauseAt: pauseAt === undefined ? undefined : Math.max(0, pauseAt) };
      }
      return undefined;
    },
    /** Stops the current run: the same story is rendered again, and can go on from where it was. */
    cancel(): void {
      position = current?.position ?? position;
      current?.cancel();
      current = undefined;
    },
    /** Another story, or a docs page, comes. */
    reset(): void {
      this.cancel();
      position = undefined;
    },
  };
}

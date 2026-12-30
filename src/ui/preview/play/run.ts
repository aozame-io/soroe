/**
 * Runs a story's `play` function and reports each interaction to the Interactions panel.
 *
 * Interactions are `step()` calls and the async helpers from `@soroe/soroe` (`type`, `waitFor`,
 * `sleep`), which call the hook installed here. Like Storybook's debugger, a run can pause
 * before interaction N: going "back" re-renders the story and replays the first N - 1, then waits.
 */
import type { PlayStatus, PlayStep } from '../../../shared/channel/channel';
import type { PlayFunction, StoryContext } from '../../../shared/types';
import { mountNotDestructured, type Mount } from '../../../story/run/mountUtils';
import { playExtras, setInstrument, type Instrument } from '../../../story/testing/instrument';
import { plainText } from '../plainText';
import { ended, runEnded, runStarted, track } from './going';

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

export const pending = (label: string, depth = 0): PlayStep => ({
  label,
  status: 'pending',
  depth,
});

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
  /** Rejects when the run is cancelled: what waits for an interaction stops waiting then. */
  const stop = Promise.withResolvers<never>();
  void ended(stop.promise);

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
      const value = await Promise.race([track(fn()), stop.promise]);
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
    runStarted();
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
      runEnded();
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
      stop.reject(new PlayCancelledError());
    },
    done,
  };
}

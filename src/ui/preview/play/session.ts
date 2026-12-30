/** The Interactions debugger's session: the current run plus what earlier runs left. */
import type { PlayStep, ToManager, ToPreview } from '../../../shared/channel/channel';
import type { Args, Parameters, PlayFunction } from '../../../shared/types';
import { ensureTestApi } from '../../../story/testing/instrument';
import { resetMocks } from '../../../story/testing/resetMocks';
import { interactionsSettled } from './going';
import { pending, type PlayInput, type PlayRun, runPlay } from './run';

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
      if (hasPlay) await ensureTestApi();
      resetMocks(parameters, args);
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
    /**
     * `cancel`, and then the interactions of the cancelled run have ended or took too long
     * (`interactionsSettled`). Awaited before the story is drawn again.
     */
    stop(): Promise<void> {
      this.cancel();
      return interactionsSettled();
    },
    settled: interactionsSettled,
    /** Another story, or a docs page, comes. */
    reset(): void {
      this.cancel();
      position = undefined;
    },
  };
}

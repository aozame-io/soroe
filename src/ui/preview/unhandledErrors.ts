/**
 * Errors nothing caught while `play` ran: thrown in an event handler or a timer, or a rejected
 * promise. As in Storybook they fail the story, unless it sets
 * `parameters.test.dangerouslyIgnoreUnhandledErrors: true`. `soroe test` watches the whole story, also
 * one without `play`, as Vitest does for Storybook.
 */
import type { ToManager } from '../../shared/channel/channel';
import { isRecord } from '../../shared/guards';
import type { Parameters } from '../../shared/types';
import { plainText } from './plainText';

export type UnhandledErrors = {
  /** Once `play` is done: throws when there were any. */
  check: () => void;
  /** What there was, to report it another way. */
  report: () => string | undefined;
  /** Often the cause of the assertion that failed: adds them to the error of a failed `play`. */
  addTo: (msg: ToManager) => ToManager;
  stop: () => void;
};

const describe = (error: unknown): string =>
  plainText(
    error instanceof Error ? (error.stack ?? `${error.name}: ${error.message}`) : String(error),
  );

function ignored(parameters: Parameters): boolean {
  const { test } = parameters;
  return isRecord(test) && test['dangerouslyIgnoreUnhandledErrors'] === true;
}

const DURING_PLAY = 'while running the play function. This might cause false positive assertions.';
/** A timer of the story before may fire late: the page is the same one. */
const DURING_TEST = 'while the story was tested (or left over from the story before it).';

/** `parametersOf` is asked when errors are reported: before the story is loaded nobody knows them. */
export function watchUnhandledErrors(
  parametersOf: () => Parameters,
  during = DURING_PLAY,
): UnhandledErrors {
  const errors = new Set<unknown>();
  const listening = new AbortController();
  const { signal } = listening;
  // An event without an error (a script of another origin, a ResizeObserver notice) says nothing
  const add = (error: unknown): void => {
    if (error !== undefined && error !== null) errors.add(error);
  };
  globalThis.addEventListener(
    'error',
    (event) => {
      add('error' in event ? event.error : undefined);
    },
    { signal },
  );
  globalThis.addEventListener(
    'unhandledrejection',
    (event) => {
      add('reason' in event ? event.reason : undefined);
    },
    { signal },
  );
  let reported = false;
  const report = (): string | undefined => {
    if (errors.size === 0 || reported || ignored(parametersOf())) return undefined;
    const count = `${String(errors.size)} unhandled error${errors.size > 1 ? 's' : ''}`;
    return [
      `Found ${count} ${during} Resolve unhandled errors or ignore unhandled errors with setting the test.dangerouslyIgnoreUnhandledErrors parameter to true.`,
      ...[...errors].map((e) => describe(e)),
    ].join('\n\n');
  };
  return {
    check: () => {
      const message = report();
      reported = true;
      if (message !== undefined) throw new Error(message);
    },
    report,
    addTo: (msg) => {
      if (msg.type !== 'playStatus' || msg.error === undefined) return msg;
      const extra = report();
      return extra === undefined ? msg : { ...msg, error: `${msg.error}\n\n${extra}` };
    },
    stop: () => {
      listening.abort();
    },
  };
}

/** Lets the browser report promises that were just rejected: it does so in a task of its own. */
async function untilReported(): Promise<void> {
  const { port1, port2 } = new MessageChannel();
  // oxlint-disable-next-line no-restricted-syntax -- タスクを 1 つずつ待つ
  for (let task = 0; task < 2; task += 1) {
    const { promise, resolve } = Promise.withResolvers<undefined>();
    port1.addEventListener('message', () => resolve(undefined), { once: true });
    port1.start();
    port2.postMessage(null);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await promise;
  }
  port1.close();
}

/** The errors nothing caught while `show` ran a story, for `soroe test`. */
export async function unhandledDuring(
  show: () => Promise<void>,
  parametersOf: () => Parameters,
): Promise<string | undefined> {
  const errors = watchUnhandledErrors(parametersOf, DURING_TEST);
  await show();
  await untilReported();
  errors.stop();
  return errors.report();
}

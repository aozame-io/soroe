/**
 * Errors nothing caught while `play` ran: thrown in an event handler or a timer, or a rejected
 * promise. As in Storybook they fail the story, unless it sets
 * `parameters.test.dangerouslyIgnoreUnhandledErrors: true`.
 */
import { isRecord } from '../../guards';
import type { Parameters } from '../../types';
import type { ToManager } from '../channel';
import { plainText } from './plainText';

export type UnhandledErrors = {
  /** Once `play` is done: throws when there were any. */
  check: () => void;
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

export function watchUnhandledErrors(parameters: Parameters): UnhandledErrors {
  const errors = new Set<unknown>();
  const listening = new AbortController();
  const { signal } = listening;
  // An event without an error (a script of another origin, a ResizeObserver notice) says nothing
  const ignore = ignored(parameters);
  const add = (error: unknown): void => {
    if (!ignore && error !== undefined && error !== null) errors.add(error);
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
    if (errors.size === 0 || reported) return undefined;
    const count = `${String(errors.size)} unhandled error${errors.size > 1 ? 's' : ''}`;
    return [
      `Found ${count} while running the play function. This might cause false positive assertions. Resolve unhandled errors or ignore unhandled errors with setting the test.dangerouslyIgnoreUnhandledErrors parameter to true.`,
      ...[...errors].map((e) => describe(e)),
    ].join('\n\n');
  };
  return {
    check: () => {
      const message = report();
      reported = true;
      if (message !== undefined) throw new Error(message);
    },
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

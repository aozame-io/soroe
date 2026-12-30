/**
 * The process that a test run of the dev server happens in. Its own process, as in Storybook: it
 * reads config files, plugins and new story files afresh (Bun keeps both for the life of a
 * process), and a run that hangs can be stopped without taking the dev server along.
 */
import { isRecord } from '../../shared/guards';
import type { StoryResult } from '../../ui/preview/recorder';
import type { ConfigOverrides } from '../config/config';
import { runTests, type TestSummary } from '../runner/runner';

export type WorkerOptions = {
  cwd: string;
  overrides: ConfigOverrides;
  /** The stories to test; every story without it. */
  storyIds?: string[] | undefined;
  a11y: boolean;
  /** Write a coverage report into this folder. */
  coverageDir?: string | undefined;
};

export type WorkerMessage =
  | { type: 'start'; total: number }
  | { type: 'result'; result: StoryResult }
  | { type: 'done'; summary: TestSummary }
  | { type: 'error'; message: string; stack?: string | undefined };

/** Runs the tests and reports with `send`; the last message is `done` or `error`. */
async function runWorker(
  { cwd, overrides, storyIds, a11y, coverageDir }: WorkerOptions,
  send: (msg: WorkerMessage) => void,
  signal: AbortSignal,
): Promise<void> {
  try {
    const summary = await runTests({
      ...overrides,
      previewOnly: true, // the dev server that started this run has built the catalog UI
      cwd,
      only: storyIds === undefined ? undefined : new Set(storyIds),
      quiet: true,
      a11y,
      development: true,
      coverageDir,
      coverageHtml: true,
      signal,
      onStart: (total) => send({ type: 'start', total }),
      onResult: (result) => send({ type: 'result', result }),
    });
    send({ type: 'done', summary });
  } catch (error) {
    const { message, stack } = error instanceof Error ? error : new Error(String(error));
    send({ type: 'error', message, stack });
  }
}

const isOptions = (msg: unknown): msg is WorkerOptions =>
  isRecord(msg) && typeof msg['cwd'] === 'string';

/** Serves one run over IPC: the first message holds its options, any later one stops it. */
export function serveWorker(proc: {
  on: (event: 'message' | 'disconnect', listener: (msg?: unknown) => void) => unknown;
  send?: ((msg: WorkerMessage) => unknown) | undefined;
  exit: () => void;
}): void {
  const stop = new AbortController();
  let started = false;
  proc.on('message', (msg) => {
    if (started || !isOptions(msg)) {
      stop.abort();
      return;
    }
    started = true;
    void (async () => {
      await runWorker(
        msg,
        (m) => {
          proc.send?.(m);
        },
        stop.signal,
      );
      proc.exit();
    })();
  });
  // the dev server went away
  proc.on('disconnect', () => stop.abort());
}

if (import.meta.main) serveWorker(process);

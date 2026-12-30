/** Starts a test run in a process of its own (./worker.ts). */
import { STORIES_ENV } from '../../compile/bundler/devBunfig';
import { MOCKS_ENV } from '../../compile/mocking/modules';
import { isRecord } from '../../shared/guards';
import { ownPath } from '../../shared/ownPaths';
import type { WorkerMessage, WorkerOptions } from './worker';

export type TestProcess = {
  /** Resolves when the process is gone. */
  exited: Promise<unknown>;
  cancel: () => void;
};

/** How long a run may take to clean up (close Chrome, remove its build) before it is killed. */
const KILL_MS = 5000;

/** What our own worker sends; the shape is checked by its `type` only. */
const isWorkerMessage = (msg: unknown): msg is WorkerMessage =>
  isRecord(msg) && ['start', 'result', 'done', 'error'].includes(String(msg['type']));

export function spawnTests(
  options: WorkerOptions,
  onMessage: (msg: WorkerMessage) => void,
  killMs = KILL_MS,
): TestProcess {
  const reported = { end: false };
  const child = Bun.spawn([process.execPath, ownPath('#internal/server/testWidget/worker')], {
    // Bun reads the project's bunfig.toml and tsconfig.json from here
    cwd: options.cwd,
    // the two are meant for the dev server's bundler plugins; the test build passes both itself
    env: { ...process.env, [STORIES_ENV]: undefined, [MOCKS_ENV]: undefined },
    stdio: ['ignore', 'ignore', 'inherit'],
    serialization: 'json',
    ipc: (msg: unknown) => {
      if (!isWorkerMessage(msg)) return;
      if (msg.type === 'done' || msg.type === 'error') reported.end = true;
      onMessage(msg);
    },
  });
  child.send(options);
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    exited: (async () => {
      const code = await child.exited;
      clearTimeout(timer);
      if (!reported.end)
        onMessage({ type: 'error', message: `The test process exited early (${String(code)})` });
    })(),
    cancel: () => {
      if (timer !== undefined || child.exitCode !== null) return;
      timer = setTimeout(() => child.kill('SIGKILL'), killMs);
      child.send({ type: 'cancel' });
    },
  };
}

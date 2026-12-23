/**
 * Runs a command with a time limit, and again when it fails or hangs. For the steps of CI that
 * fetch from elsewhere (the OS libraries of a browser): one of them once hung until the job's own
 * 15 minutes were over, before any test had run.
 *
 * usage: bun scripts/retry.ts <seconds> <tries> <command> [args...]
 */
import { spawn } from 'node:child_process';

const [seconds = '', tries = '', ...command] = process.argv.slice(2);
const limit = Number(seconds) * 1000;
const count = Number(tries);
/** So long a process may take to stop when asked, and again when made to. */
const GRACE_MS = 5000;
if (!(limit > 0) || !(count > 0) || command.length === 0) {
  console.error('usage: bun scripts/retry.ts <seconds> <tries> <command> [args...]');
  process.exit(2);
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** The processes that `root` has started, and theirs (not on Windows, where there is no `ps`). */
async function descendants(root: number): Promise<number[]> {
  const ps = Bun.spawn(['ps', '-eo', 'pid=,ppid='], { stdout: 'pipe', stderr: 'ignore' });
  const stdout = await new Response(ps.stdout).text();
  if ((await ps.exited) !== 0) return [];
  const children = new Map<number, number[]>();
  for (const line of stdout.split('\n')) {
    const [pid, parent] = line.trim().split(/\s+/u).map(Number);
    if (pid === undefined || parent === undefined || Number.isNaN(pid)) continue;
    children.set(parent, [...(children.get(parent) ?? []), pid]);
  }
  const found: number[] = [];
  for (let next = [root]; next.length > 0; next = next.flatMap((pid) => children.get(pid) ?? []))
    found.push(...next);
  return found.slice(1);
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Another user's (root's, under sudo): it is there, only not ours to signal
    return error instanceof Error && 'code' in error && error.code === 'EPERM';
  }
}

/** Sends the signal, through sudo for what belongs to root (apt-get under `sudo`). */
async function signal(pids: readonly number[], name: 'SIGTERM' | 'SIGKILL'): Promise<void> {
  const denied: number[] = [];
  for (const pid of pids) {
    try {
      process.kill(pid, name);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'EPERM') denied.push(pid);
    }
  }
  if (denied.length === 0) return;
  const kill = ['sudo', '-n', 'kill', `-${name.slice(3)}`, ...denied.map(String)];
  await Bun.spawn(kill, { stdout: 'ignore', stderr: 'ignore' }).exited;
}

/**
 * Ends everything the command has started and waits until it is gone. A process group is not enough:
 * `sudo` puts apt-get out of our reach, and one left behind holds the lock of dpkg, so that every
 * later attempt failed at once. Asked to stop first, then made to.
 */
async function end(root: number): Promise<void> {
  const started = [root, ...(await descendants(root))];
  const left = (): number[] => started.filter(isAlive);
  for (const name of ['SIGTERM', 'SIGKILL'] as const) {
    // oxlint-disable-next-line no-await-in-loop -- 順に: 頼んで、待って、それでも残れば止める
    await signal(left(), name);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    for (let waited = 0; left().length > 0 && waited < GRACE_MS; waited += 100) await sleep(100);
  }
}

function attempt(): Promise<number | 'timeout'> {
  const [file = '', ...args] = command;
  const child = spawn(file, args, { stdio: ['ignore', 'inherit', 'inherit'], detached: true });
  let late = false;
  let ended: Promise<void> = Promise.resolve();
  const timer = setTimeout(() => {
    late = true;
    if (child.pid !== undefined) ended = end(child.pid);
  }, limit);
  return new Promise((resolve) => {
    child.on('error', () => {
      clearTimeout(timer);
      resolve(127);
    });
    child.on('exit', (code) => {
      clearTimeout(timer);
      const finish = async (): Promise<void> => {
        await ended;
        resolve(late ? 'timeout' : (code ?? 1));
      };
      void finish();
    });
  });
}

let last: number | 'timeout' = 1;
for (let i = 1; i <= count; i += 1) {
  // oxlint-disable-next-line no-await-in-loop -- 1 回ずつ順に試す
  last = await attempt();
  if (last === 0) break;
  const why = last === 'timeout' ? `no end after ${seconds} s` : `exit code ${String(last)}`;
  console.error(`retry: attempt ${String(i)} of ${tries} failed (${why})`);
}
process.exit(last === 0 ? 0 : 1);
